package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Players build their own figure here. */
@RestController
class AvatarController {

    private final Accounts accounts;
    private final Avatars avatars;
    private final Village village;

    AvatarController(Accounts accounts, Avatars avatars, Village village) {
        this.accounts = accounts;
        this.avatars = avatars;
        this.village = village;
    }

    /** Answers 204 to whoever has not built one yet. */
    @GetMapping("/api/account/avatar")
    ResponseEntity<Map<String, Integer>> avatar(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        Account account = accounts.require(token, Role.PLAYER);
        return avatars.of(account.id())
            .map(avatar -> ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(avatar))
            .orElseGet(() -> ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build());
    }

    @PutMapping("/api/account/avatar")
    ResponseEntity<Void> change(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @RequestBody Map<String, Integer> avatar) {
        Account account = accounts.require(token, Role.PLAYER);
        avatars.set(account.id(), avatar);
        village.dress(account.id(), avatar);
        return ResponseEntity.noContent().build();
    }
}
