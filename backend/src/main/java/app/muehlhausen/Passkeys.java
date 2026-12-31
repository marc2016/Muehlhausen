package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import com.yubico.webauthn.AssertionRequest;
import com.yubico.webauthn.AssertionResult;
import com.yubico.webauthn.CredentialRepository;
import com.yubico.webauthn.FinishAssertionOptions;
import com.yubico.webauthn.FinishRegistrationOptions;
import com.yubico.webauthn.RegisteredCredential;
import com.yubico.webauthn.RegistrationResult;
import com.yubico.webauthn.RelyingParty;
import com.yubico.webauthn.StartAssertionOptions;
import com.yubico.webauthn.StartRegistrationOptions;
import com.yubico.webauthn.data.AuthenticatorSelectionCriteria;
import com.yubico.webauthn.data.ByteArray;
import com.yubico.webauthn.data.PublicKeyCredential;
import com.yubico.webauthn.data.PublicKeyCredentialCreationOptions;
import com.yubico.webauthn.data.PublicKeyCredentialDescriptor;
import com.yubico.webauthn.data.RelyingPartyIdentity;
import com.yubico.webauthn.data.ResidentKeyRequirement;
import com.yubico.webauthn.data.UserIdentity;
import com.yubico.webauthn.data.UserVerificationRequirement;
import com.yubico.webauthn.exception.AssertionFailedException;
import com.yubico.webauthn.exception.RegistrationFailedException;
import java.io.IOException;
import java.net.URI;
import java.nio.ByteBuffer;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Knows the players' passkeys, with which they sign in without a name and a password. */
@Component
class Passkeys implements CredentialRepository {

    record Passkey(long id, String name, Instant createdAt, Instant usedAt) {
    }

    /** What the browser hands to the device, and the ticket that it sends back with the answer. */
    record Question(String ticket, String options) {
    }

    /** One of the two is null. */
    private record Asked(PublicKeyCredentialCreationOptions creation, AssertionRequest assertion, long account,
        long since) {

        boolean isOver() {
            return System.nanoTime() - since > TIME.toNanos();
        }
    }

    private static final Duration TIME = Duration.ofMinutes(5);
    private static final int MAX_ASKED = 10_000;
    private static final int MAX_PASSKEYS = 10;
    private static final int MAX_NAME = 40;

    private final JdbcClient database;
    private final String publicHost;
    /** Each question counts once. A flood pushes out the oldest instead of filling the memory. */
    private final Map<String, Asked> asked = new LinkedHashMap<>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Asked> eldest) {
            return size() > MAX_ASKED || eldest.getValue().isOver();
        }
    };

    Passkeys(JdbcClient database, @Value("${muehlhausen.mail.public-url}") String publicUrl) {
        this.database = database;
        this.publicHost = host(publicUrl);
    }

    List<Passkey> of(Account account) {
        return database.sql("select * from passkey where account_id = ? order by id").param(account.id())
            .query((row, number) -> new Passkey(row.getLong("id"), row.getString("name"),
                instant(row, "created_at"), instant(row, "used_at")))
            .list();
    }

    Question askForNew(Account account, String host) {
        requireRoom(account);
        PublicKeyCredentialCreationOptions options = site(host).startRegistration(StartRegistrationOptions.builder()
            .user(UserIdentity.builder().name(account.name()).displayName(account.name()).id(handle(account.id()))
                .build())
            .authenticatorSelection(AuthenticatorSelectionCriteria.builder()
                // The device knows who the player is, and asks for the finger, the face or the PIN.
                .residentKey(ResidentKeyRequirement.REQUIRED)
                .userVerification(UserVerificationRequirement.REQUIRED).build())
            .timeout(TIME.toMillis()).build());
        try {
            return ask(new Asked(options, null, account.id(), System.nanoTime()), options.toCredentialsCreateJson());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    void add(Account account, String host, String ticket, String givenName, String answer) {
        Asked question = take(ticket);
        if (question.creation() == null || question.account() != account.id()) {
            throw old();
        }
        requireRoom(account);
        String name = givenName == null ? "" : givenName.replaceAll("\\p{Cntrl}", "").strip();
        if (name.isEmpty() || name.length() > MAX_NAME) {
            name = "Passkey";
        }
        try {
            RegistrationResult result = site(host).finishRegistration(FinishRegistrationOptions.builder()
                .request(question.creation()).response(PublicKeyCredential.parseRegistrationResponseJson(answer))
                .build());
            database.sql("""
                insert into passkey (account_id, credential_id, public_key, sign_count, name) values (?, ?, ?, ?, ?)
                """)
                .param(account.id()).param(result.getKeyId().getId().getBytes())
                .param(result.getPublicKeyCose().getBytes()).param(result.getSignatureCount()).param(name).update();
        } catch (IOException | RegistrationFailedException | IllegalArgumentException | DuplicateKeyException e) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "passkey");
        }
    }

    /** Returns whether there was such a passkey. */
    boolean remove(Account account, long id) {
        return database.sql("delete from passkey where id = ? and account_id = ?").param(id).param(account.id()).update() > 0;
    }

    Question askWho(String host) {
        AssertionRequest request = site(host).startAssertion(StartAssertionOptions.builder()
            .userVerification(UserVerificationRequirement.REQUIRED).timeout(TIME.toMillis()).build());
        try {
            return ask(new Asked(null, request, 0, System.nanoTime()), request.toCredentialsGetJson());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Whose passkey this is. */
    Account signIn(String host, String ticket, String answer) {
        Asked question = take(ticket);
        if (question.assertion() == null) {
            throw old();
        }
        AssertionResult result;
        try {
            result = site(host).finishAssertion(FinishAssertionOptions.builder().request(question.assertion())
                .response(PublicKeyCredential.parseAssertionResponseJson(answer)).build());
        } catch (IOException | AssertionFailedException | IllegalArgumentException e) {
            throw unknown();
        }
        if (!result.isSuccess()) {
            throw unknown();
        }
        byte[] credential = result.getCredential().getCredentialId().getBytes();
        record Owner(Account account, boolean blocked) {
        }
        Owner owner = database.sql("""
            select a.* from passkey p join account a on a.id = p.account_id where p.credential_id = ?
            """).param(credential)
            .query((row, number) -> new Owner(Accounts.read(row, number), row.getBoolean("blocked"))).optional()
            .orElseThrow(Passkeys::unknown);
        if (owner.blocked()) {
            throw new Refusal(HttpStatus.FORBIDDEN, "blocked");
        }
        database.sql("update passkey set sign_count = ?, used_at = now() where credential_id = ?")
            .param(result.getSignatureCount()).param(credential).update();
        return owner.account();
    }

    // What the library asks for. Its user names are the names of the accounts.

    @Override
    public Set<PublicKeyCredentialDescriptor> getCredentialIdsForUsername(String name) {
        return database.sql("""
            select p.credential_id from passkey p join account a on a.id = p.account_id where a.name = ?
            """).param(name).query(byte[].class).list().stream()
            .map(id -> PublicKeyCredentialDescriptor.builder().id(new ByteArray(id)).build())
            .collect(Collectors.toSet());
    }

    @Override
    public Optional<ByteArray> getUserHandleForUsername(String name) {
        return database.sql("select id from account where name = ?").param(name).query(Long.class).optional()
            .map(Passkeys::handle);
    }

    @Override
    public Optional<String> getUsernameForUserHandle(ByteArray handle) {
        if (handle.size() != Long.BYTES) {
            return Optional.empty();
        }
        return database.sql("select name from account where id = ?").param(ByteBuffer.wrap(handle.getBytes()).getLong())
            .query(String.class).optional();
    }

    @Override
    public Optional<RegisteredCredential> lookup(ByteArray credential, ByteArray handle) {
        return lookupAll(credential).stream().filter(found -> found.getUserHandle().equals(handle)).findAny();
    }

    @Override
    public Set<RegisteredCredential> lookupAll(ByteArray credential) {
        return database.sql("select * from passkey where credential_id = ?").param(credential.getBytes())
            .query((row, number) -> RegisteredCredential.builder().credentialId(credential)
                .userHandle(handle(row.getLong("account_id")))
                .publicKeyCose(new ByteArray(row.getBytes("public_key")))
                .signatureCount(row.getLong("sign_count")).build())
            .list().stream().collect(Collectors.toSet());
    }

    /**
     * Passkeys belong to a domain. The one that is set counts, otherwise the one that the
     * browser asked for. A foreign one gains nothing by that: the device signs for the
     * domain that it sees, and only with a passkey that was made there.
     */
    private RelyingParty site(String requested) {
        String host = publicHost != null ? publicHost : requested.toLowerCase(Locale.ROOT);
        // Browsers offer passkeys with TLS only, except on the own computer.
        Set<String> origins = host.equals("localhost") ? Set.of("https://localhost", "http://localhost")
            : Set.of("https://" + host);
        return RelyingParty.builder().identity(RelyingPartyIdentity.builder().id(host).name("Mühlhausen").build())
            .credentialRepository(this).origins(origins).allowOriginPort(true).build();
    }

    private Question ask(Asked question, String options) {
        String ticket = Secrets.random(40);
        synchronized (asked) {
            asked.put(ticket, question);
        }
        return new Question(ticket, options);
    }

    private Asked take(String ticket) {
        Asked question;
        synchronized (asked) {
            question = asked.remove(ticket);
        }
        if (question == null || question.isOver()) {
            throw old();
        }
        return question;
    }

    private void requireRoom(Account account) {
        if (of(account).size() >= MAX_PASSKEYS) {
            throw new Refusal(HttpStatus.CONFLICT, "passkeys");
        }
    }

    private static Refusal old() {
        return new Refusal(HttpStatus.GONE, "passkey-time");
    }

    private static Refusal unknown() {
        return new Refusal(HttpStatus.UNAUTHORIZED, "passkey-unknown");
    }

    private static ByteArray handle(long account) {
        return new ByteArray(ByteBuffer.allocate(Long.BYTES).putLong(account).array());
    }

    private static String host(String url) {
        try {
            String host = URI.create(url.strip()).getHost();
            return host == null ? null : host.toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static Instant instant(ResultSet row, String column) throws SQLException {
        OffsetDateTime time = row.getObject(column, OffsetDateTime.class);
        return time == null ? null : time.toInstant();
    }
}
