package app.muehlhausen;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** The secret of whoever runs the server. It makes the first admin. */
@Component
class AdminCode {

    private final byte[] code;

    AdminCode(@Value("${muehlhausen.admin-code}") String code) {
        // Scripts send the code in a header, which takes plain characters only.
        if (!code.isEmpty() && !code.matches("[!-~]{12,}")) {
            throw new IllegalStateException(
                "MUEHLHAUSEN_ADMIN_CODE must have at least 12 letters, digits or signs, without spaces or umlauts");
        }
        this.code = code.getBytes(StandardCharsets.US_ASCII);
    }

    boolean matches(String given) {
        return code.length > 0 && given != null
            && MessageDigest.isEqual(code, given.getBytes(StandardCharsets.UTF_8));
    }
}
