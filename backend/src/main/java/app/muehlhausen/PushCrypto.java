package app.muehlhausen;

import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECFieldFp;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/** Encrypts notifications so that only the browser can read them (RFC 8291), and signs requests (RFC 8292). */
final class PushCrypto {

    static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    /** An uncompressed point of the curve P-256. */
    private static final int POINT = 65;
    private static final int SECRET = 16;
    private static final int RECORD = 4096;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final ECParameterSpec CURVE;

    static {
        try {
            AlgorithmParameters parameters = AlgorithmParameters.getInstance("EC");
            parameters.init(new ECGenParameterSpec("secp256r1"));
            CURVE = parameters.getParameterSpec(ECParameterSpec.class);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private PushCrypto() {
    }

    static KeyPair newKeys() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
            generator.initialize(CURVE, RANDOM);
            return generator.generateKeyPair();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Can something be encrypted for a browser with these? */
    static boolean isValid(byte[] point, byte[] secret) {
        if (point.length != POINT || point[0] != 4 || secret.length != SECRET) {
            return false;
        }
        BigInteger x = new BigInteger(1, Arrays.copyOfRange(point, 1, 33));
        BigInteger y = new BigInteger(1, Arrays.copyOfRange(point, 33, POINT));
        BigInteger p = ((ECFieldFp) CURVE.getCurve().getField()).getP();
        return x.compareTo(p) < 0 && y.compareTo(p) < 0 && y.pow(2).mod(p).equals(
            x.pow(3).add(CURVE.getCurve().getA().multiply(x)).add(CURVE.getCurve().getB()).mod(p));
    }

    static byte[] encrypt(byte[] text, byte[] browserKey, byte[] secret) throws GeneralSecurityException {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return encrypt(text, browserKey, secret, newKeys(), salt);
    }

    static byte[] encrypt(byte[] text, byte[] browserKey, byte[] secret, KeyPair own, byte[] salt)
        throws GeneralSecurityException {
        KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
        agreement.init(own.getPrivate());
        agreement.doPhase(KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(
            new BigInteger(1, Arrays.copyOfRange(browserKey, 1, 33)),
            new BigInteger(1, Arrays.copyOfRange(browserKey, 33, POINT))), CURVE)), true);
        byte[] ownKey = point((ECPublicKey) own.getPublic());
        byte[] shared = derive(hmac(secret, agreement.generateSecret()),
            join(ascii("WebPush: info\0"), browserKey, ownKey), 32);
        byte[] base = hmac(salt, shared);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE,
            new SecretKeySpec(derive(base, ascii("Content-Encoding: aes128gcm\0"), 16), "AES"),
            new GCMParameterSpec(128, derive(base, ascii("Content-Encoding: nonce\0"), 12)));
        // The 2 marks the last record.
        byte[] sealed = cipher.doFinal(join(text, new byte[] {2}));
        return join(salt, ByteBuffer.allocate(5).putInt(RECORD).put((byte) POINT).array(), ownKey, sealed);
    }

    static byte[] point(ECPublicKey key) {
        byte[] point = new byte[POINT];
        point[0] = 4;
        put(key.getW().getAffineX(), point, 1);
        put(key.getW().getAffineY(), point, 33);
        return point;
    }

    private static void put(BigInteger number, byte[] to, int at) {
        byte[] bytes = number.toByteArray();
        int length = Math.min(bytes.length, 32);
        System.arraycopy(bytes, bytes.length - length, to, at + 32 - length, length);
    }

    /** The header in which the server says who it is. */
    static String authorization(PrivateKey key, byte[] publicKey, String audience, String subject, long expires)
        throws GeneralSecurityException {
        String content = ENCODER.encodeToString(ascii("{\"typ\":\"JWT\",\"alg\":\"ES256\"}")) + "."
            + ENCODER.encodeToString("{\"aud\":\"%s\",\"exp\":%d,\"sub\":\"%s\"}".formatted(audience, expires, subject)
                .getBytes(StandardCharsets.UTF_8));
        Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
        signature.initSign(key);
        signature.update(ascii(content));
        return "vapid t=" + content + "." + ENCODER.encodeToString(signature.sign()) + ", k="
            + ENCODER.encodeToString(publicKey);
    }

    /** The second step of HKDF, for at most 32 bytes. */
    private static byte[] derive(byte[] key, byte[] info, int length) throws GeneralSecurityException {
        return Arrays.copyOf(hmac(key, join(info, new byte[] {1})), length);
    }

    private static byte[] hmac(byte[] key, byte[] text) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(text);
    }

    private static byte[] join(byte[]... parts) {
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            all.writeBytes(part);
        }
        return all.toByteArray();
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }
}
