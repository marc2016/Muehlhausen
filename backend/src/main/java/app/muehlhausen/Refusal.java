package app.muehlhausen;

import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** The server does not do what was asked. The game turns the reason into a sentence. */
class Refusal extends RuntimeException {

    private final HttpStatus status;

    Refusal(HttpStatus status, String reason) {
        super(reason, null, false, false);
        this.status = status;
    }

    @RestControllerAdvice
    static class Answer {

        @ExceptionHandler
        ResponseEntity<Map<String, String>> answer(Refusal refusal) {
            return ResponseEntity.status(refusal.status).cacheControl(CacheControl.noStore())
                .body(Map.of("error", refusal.getMessage()));
        }
    }
}
