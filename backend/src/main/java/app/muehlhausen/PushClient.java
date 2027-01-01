package app.muehlhausen;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.PrivateKey;
import java.security.interfaces.ECPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Duration;
import java.time.Instant;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Hands notifications to the push services of the browsers, which pass them on to the phones. */
@Component
class PushClient {

    /** A browser: where its push service takes notifications, and what they are encrypted with. */
    record Device(String endpoint, byte[] publicKey, byte[] secret) {
    }

    private record Keys(PrivateKey privateKey, byte[] publicKey) {
    }

    private static final Duration TIMEOUT = Duration.ofSeconds(10);
    /** Push services want an address for the case that something is wrong with the server. */
    private static final String PROJECT = "https://github.com/marc2016/Muehlhausen";

    private final Mailer mailer;
    private final Keys keys;
    // It follows no redirects, so nothing leads away from the known push services.
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();

    PushClient(JdbcClient database, Mailer mailer) {
        this.mailer = mailer;
        KeyPair fresh = PushCrypto.newKeys();
        database.sql("insert into push_key (public_key, private_key) values (?, ?) on conflict do nothing")
            .param(PushCrypto.point((ECPublicKey) fresh.getPublic())).param(fresh.getPrivate().getEncoded()).update();
        keys = database.sql("select * from push_key").query((row, number) -> {
            try {
                return new Keys(KeyFactory.getInstance("EC")
                    .generatePrivate(new PKCS8EncodedKeySpec(row.getBytes("private_key"))), row.getBytes("public_key"));
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException(e);
            }
        }).single();
    }

    /** With this key a browser accepts notifications from this server only. */
    String publicKey() {
        return PushCrypto.ENCODER.encodeToString(keys.publicKey());
    }

    /** Returns the status with which the push service answered. It forgets the notification after `keep`. */
    int send(Device device, byte[] text, Duration keep) throws IOException, InterruptedException {
        URI address = URI.create(device.endpoint());
        String subject = mailer.publicUrl().startsWith("https://") ? mailer.publicUrl() : PROJECT;
        try {
            HttpRequest request = HttpRequest.newBuilder(address).timeout(TIMEOUT)
                .header("Authorization", PushCrypto.authorization(keys.privateKey(), keys.publicKey(),
                    address.getScheme() + "://" + address.getAuthority(), subject,
                    Instant.now().plus(Duration.ofHours(12)).getEpochSecond()))
                .header("Content-Encoding", "aes128gcm")
                .header("Content-Type", "application/octet-stream")
                .header("TTL", String.valueOf(keep.toSeconds()))
                .POST(HttpRequest.BodyPublishers.ofByteArray(
                    PushCrypto.encrypt(text, device.publicKey(), device.secret())))
                .build();
            return http.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
        } catch (GeneralSecurityException e) {
            throw new IOException(e);
        }
    }
}
