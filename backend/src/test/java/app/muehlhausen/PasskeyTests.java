package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = "muehlhausen.mail.public-url=https://spiel.example/")
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class PasskeyTests {

    private static final String PASSWORD = "geheim und lang";
    private static final String ORIGIN = "https://spiel.example";
    private static final Cookie NOBODY = new Cookie("other", "x");
    private static final JsonMapper JSON = new JsonMapper();

    @Autowired
    JdbcClient database;

    @Autowired
    Accounts accounts;

    @Autowired
    MockMvc server;

    @BeforeEach
    void empty() {
        database.sql("delete from account").update();
        accounts.setRegistrationOpen(true);
    }

    /** Does what a phone does: keeps a key and signs with it. */
    private static class Device {

        final KeyPair key;
        final byte[] id = Secrets.random(16).getBytes(StandardCharsets.UTF_8);
        String origin = ORIGIN;
        /** Present, and checked by finger, face or PIN. */
        int flags = 0x05;
        int count;
        String handle;

        Device() throws Exception {
            KeyPairGenerator keys = KeyPairGenerator.getInstance("EC");
            keys.initialize(new ECGenParameterSpec("secp256r1"));
            key = keys.generateKeyPair();
        }

        String create(JsonNode options) throws Exception {
            JsonNode asked = options.get("publicKey");
            handle = asked.get("user").get("id").asString();
            ByteArrayOutputStream data = new ByteArrayOutputStream();
            data.write(head(asked.get("rp").get("id").asString(), flags | 0x40));
            data.write(new byte[16]);
            data.write(new byte[] { 0, (byte) id.length });
            data.write(id);
            ECPublicKey point = (ECPublicKey) key.getPublic();
            data.write(new byte[] { (byte) 0xa5, 1, 2, 3, 0x26, 0x20, 1, 0x21, 0x58, 32 });
            data.write(coordinate(point.getW().getAffineX()));
            data.write(new byte[] { 0x22, 0x58, 32 });
            data.write(coordinate(point.getW().getAffineY()));
            ByteArrayOutputStream attestation = new ByteArrayOutputStream();
            attestation.write(0xa3);
            text(attestation, "fmt");
            text(attestation, "none");
            text(attestation, "attStmt");
            attestation.write(0xa0);
            text(attestation, "authData");
            attestation.write(new byte[] { 0x58, (byte) data.size() });
            attestation.write(data.toByteArray());
            return credential("'attestationObject':'%s','clientDataJSON':'%s'".formatted(
                encode(attestation.toByteArray()), encode(client("webauthn.create", asked))));
        }

        String get(JsonNode options) throws Exception {
            JsonNode asked = options.get("publicKey");
            byte[] data = head(asked.get("rpId").asString(), flags), client = client("webauthn.get", asked);
            Signature signature = Signature.getInstance("SHA256withECDSA");
            signature.initSign(key.getPrivate());
            signature.update(data);
            signature.update(sha256(client));
            return credential("'authenticatorData':'%s','clientDataJSON':'%s','signature':'%s','userHandle':'%s'"
                .formatted(encode(data), encode(client), encode(signature.sign()), handle));
        }

        private String credential(String response) {
            return "{'type':'public-key','id':'%1$s','rawId':'%1$s','clientExtensionResults':{},'response':{%2$s}}"
                .formatted(encode(id), response);
        }

        private byte[] client(String type, JsonNode asked) {
            return "{\"type\":\"%s\",\"challenge\":\"%s\",\"origin\":\"%s\"}"
                .formatted(type, asked.get("challenge").asString(), origin).getBytes(StandardCharsets.UTF_8);
        }

        private byte[] head(String site, int flags) throws Exception {
            return ByteBuffer.allocate(37).put(sha256(site.getBytes(StandardCharsets.UTF_8))).put((byte) flags)
                .putInt(count).array();
        }

        private static byte[] sha256(byte[] data) throws Exception {
            return MessageDigest.getInstance("SHA-256").digest(data);
        }

        private static byte[] coordinate(BigInteger number) {
            byte[] bytes = number.toByteArray(), padded = new byte[32];
            int length = Math.min(32, bytes.length);
            System.arraycopy(bytes, bytes.length - length, padded, 32 - length, length);
            return padded;
        }

        private static void text(ByteArrayOutputStream out, String text) {
            out.write(0x60 + text.length());
            out.writeBytes(text.getBytes(StandardCharsets.UTF_8));
        }

        private static String encode(byte[] data) {
            return Base64.getUrlEncoder().withoutPadding().encodeToString(data);
        }
    }

    private ResultActions send(String path, Cookie session, String body) throws Exception {
        return server.perform(post(path).cookie(session).contentType(MediaType.APPLICATION_JSON)
            .content(body.replace('\'', '"')));
    }

    private static JsonNode body(ResultActions answer) throws Exception {
        return JSON.readTree(answer.andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private static Cookie session(ResultActions answer) throws Exception {
        return answer.andExpect(status().isOk()).andReturn().getResponse().getCookie(AccountController.COOKIE);
    }

    private Cookie register(String name) {
        return new Cookie(AccountController.COOKIE, accounts.open(accounts.register(name, PASSWORD)));
    }

    private JsonNode askForNew(Cookie session) throws Exception {
        return body(send("/api/account/passkeys/options", session, "{'password':'" + PASSWORD + "'}"));
    }

    private static String reply(JsonNode question, String credential) {
        return "{'ticket':'%s','name':'iPhone','credential':%s}".formatted(question.get("ticket").asString(), credential);
    }

    private ResultActions add(Cookie session, Device device) throws Exception {
        JsonNode question = askForNew(session);
        return send("/api/account/passkeys", session, reply(question, device.create(question.get("options"))));
    }

    private ResultActions signIn(Device device) throws Exception {
        JsonNode question = body(send("/api/session/passkey/options", NOBODY, "{}"));
        return send("/api/session/passkey", NOBODY, reply(question, device.get(question.get("options"))));
    }

    @Test
    void aPasskeySignsInWithoutAName() throws Exception {
        Cookie anna = register("Anna");
        register("Ben");
        Device phone = new Device();
        add(anna, phone).andExpect(status().isOk()).andExpect(jsonPath("$[0].name").value("iPhone"))
            .andExpect(jsonPath("$[0].usedAt").isEmpty());

        phone.count = 1;
        server.perform(get("/api/account").cookie(session(signIn(phone))))
            .andExpect(jsonPath("$.account.name").value("Anna"));
        String list = "/api/account/passkeys";
        JsonNode passkeys = body(server.perform(get(list).cookie(anna)));
        assertThat(passkeys.get(0).get("usedAt").isNull()).isFalse();

        // The same count again: somebody has a copy.
        signIn(phone).andExpect(status().isUnauthorized());

        server.perform(delete(list + "/" + passkeys.get(0).get("id").asLong()).cookie(anna))
            .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        phone.count = 2;
        signIn(phone).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("passkey-unknown"));
    }

    @Test
    void addingNeedsTheSessionAndThePassword() throws Exception {
        Cookie anna = register("Anna"), ben = register("Ben");
        String options = "/api/account/passkeys/options";
        send(options, NOBODY, "{'password':'" + PASSWORD + "'}").andExpect(status().isUnauthorized());
        send(options, anna, "{'password':'falsch'}").andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error").value("wrong"));

        JsonNode question = askForNew(anna);
        send("/api/account/passkeys", ben, reply(question, new Device().create(question.get("options"))))
            .andExpect(status().isGone());
    }

    @Test
    void onlyTheOwnerRemovesAPasskey() throws Exception {
        Cookie anna = register("Anna"), ben = register("Ben");
        Device phone = new Device();
        long id = body(add(anna, phone)).get(0).get("id").asLong();
        server.perform(delete("/api/account/passkeys/" + id).cookie(ben));
        signIn(phone).andExpect(status().isOk());
    }

    @Test
    void eachQuestionCountsOnce() throws Exception {
        Device phone = new Device();
        add(register("Anna"), phone).andExpect(status().isOk());
        JsonNode question = body(send("/api/session/passkey/options", NOBODY, "{}"));
        String answer = reply(question, phone.get(question.get("options")));
        send("/api/session/passkey", NOBODY, answer).andExpect(status().isOk());
        send("/api/session/passkey", NOBODY, answer).andExpect(status().isGone())
            .andExpect(jsonPath("$.error").value("passkey-time"));

        // An answer to another question.
        JsonNode next = body(send("/api/session/passkey/options", NOBODY, "{}"));
        send("/api/session/passkey", NOBODY, reply(next, phone.get(question.get("options"))))
            .andExpect(status().isUnauthorized());
        send("/api/session/passkey", NOBODY, "{}").andExpect(status().isGone());
    }

    @Test
    void foreignSitesKeysAndUncheckedPeopleAreRefused() throws Exception {
        Cookie anna = register("Anna");
        Device phone = new Device();
        phone.origin = "https://spie1.example";
        add(anna, phone).andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("passkey"));
        phone.origin = ORIGIN;
        add(anna, phone).andExpect(status().isOk());

        phone.origin = "https://spie1.example";
        signIn(phone).andExpect(status().isUnauthorized());
        phone.origin = ORIGIN;
        phone.flags = 0x01;
        signIn(phone).andExpect(status().isUnauthorized());
        phone.flags = 0x05;

        Device thief = new Device();
        System.arraycopy(phone.id, 0, thief.id, 0, phone.id.length);
        thief.handle = phone.handle;
        signIn(thief).andExpect(status().isUnauthorized());
        signIn(phone).andExpect(status().isOk());

        JsonNode question = body(send("/api/session/passkey/options", NOBODY, "{}"));
        send("/api/session/passkey", NOBODY, reply(question, "{'id':'x'}")).andExpect(status().isUnauthorized());
    }

    @Test
    void whoIsBlockedStaysOut() throws Exception {
        Device phone = new Device();
        add(register("Anna"), phone).andExpect(status().isOk());
        accounts.setBlocked(database.sql("select id from account").query(Long.class).single(), true);
        signIn(phone).andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("blocked"));
    }

    @Test
    void thereIsRoomForTen() throws Exception {
        Cookie anna = register("Anna");
        for (int i = 0; i < 10; i++) {
            add(anna, new Device()).andExpect(status().isOk());
        }
        send("/api/account/passkeys/options", anna, "{'password':'" + PASSWORD + "'}")
            .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("passkeys"));
    }
}
