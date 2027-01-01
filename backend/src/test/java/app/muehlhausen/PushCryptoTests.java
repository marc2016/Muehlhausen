package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECPoint;
import java.security.spec.ECPrivateKeySpec;
import java.security.spec.ECPublicKeySpec;
import java.util.Arrays;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PushCryptoTests {

    private static final String BROWSER =
        "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String SERVER =
        "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";

    private static byte[] bytes(String text) {
        return Base64.getUrlDecoder().decode(text);
    }

    /** The example of RFC 8291, section 5. */
    @Test
    void encryptsAsTheStandardSays() throws Exception {
        ECPublicKey any = (ECPublicKey) PushCrypto.newKeys().getPublic();
        byte[] point = bytes(SERVER);
        KeyFactory keys = KeyFactory.getInstance("EC");
        PublicKey publicKey = keys.generatePublic(new ECPublicKeySpec(new ECPoint(
            new BigInteger(1, Arrays.copyOfRange(point, 1, 33)),
            new BigInteger(1, Arrays.copyOfRange(point, 33, 65))), any.getParams()));
        PrivateKey privateKey = keys.generatePrivate(new ECPrivateKeySpec(
            new BigInteger(1, bytes("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw")), any.getParams()));
        byte[] sealed = PushCrypto.encrypt("When I grow up, I want to be a watermelon".getBytes(StandardCharsets.UTF_8),
            bytes(BROWSER), bytes("BTBZMqHH6r4Tts7J_aSIgg"), new KeyPair(publicKey, privateKey),
            bytes("DGv6ra1nlYgDCS1FRnbzlw"));
        assertThat(PushCrypto.ENCODER.encodeToString(sealed)).isEqualTo(
            "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK"
                + "6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
    }

    @Test
    void knowsKeysThatAreNone() {
        byte[] key = bytes(BROWSER);
        assertThat(PushCrypto.isValid(key, new byte[16])).isTrue();
        assertThat(PushCrypto.isValid(key, new byte[15])).isFalse();
        assertThat(PushCrypto.isValid(new byte[0], new byte[16])).isFalse();
        key[64]++;
        assertThat(PushCrypto.isValid(key, new byte[16])).isFalse();
    }

    @Test
    void signsForOnePushService() throws Exception {
        KeyPair keys = PushCrypto.newKeys();
        byte[] point = PushCrypto.point((ECPublicKey) keys.getPublic());
        String header = PushCrypto.authorization(keys.getPrivate(), point, "https://web.push.apple.com",
            "https://example.org", 1234);
        String[] token = header.substring("vapid t=".length(), header.indexOf(", k=")).split("\\.");
        assertThat(new String(bytes(token[1]), StandardCharsets.UTF_8))
            .isEqualTo("{\"aud\":\"https://web.push.apple.com\",\"exp\":1234,\"sub\":\"https://example.org\"}");
        Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
        signature.initVerify(keys.getPublic());
        signature.update((token[0] + "." + token[1]).getBytes(StandardCharsets.US_ASCII));
        assertThat(signature.verify(bytes(token[2]))).isTrue();
        assertThat(header).endsWith(", k=" + PushCrypto.ENCODER.encodeToString(point));
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "https://fcm.googleapis.com/fcm/send/abc:def",
        "https://web.push.apple.com/QGuQ",
        "https://updates.push.services.mozilla.com/wpush/v2/gAAA",
        "https://db5p.notify.windows.com/w/?token=BQ%3d"})
    void knowsThePushServices(String endpoint) {
        assertThat(Pushes.isService(endpoint)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "http://fcm.googleapis.com/a",
        "https://fcm.googleapis.com:8443/a",
        "https://fcm.googleapis.com@localhost/a",
        "https://fcm.googleapis.com.example.org/a",
        "https://evilpush.apple.com/a",
        "https://localhost/a",
        "https://169.254.169.254/a",
        "file:///etc/passwd",
        "not an address"})
    void sendsNothingElsewhere(String endpoint) {
        assertThat(Pushes.isService(endpoint)).isFalse();
    }
}
