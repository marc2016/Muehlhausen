package app.muehlhausen;

import app.muehlhausen.Accounts.Role;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Players keep their list of friends here. */
@RestController
class FriendController {

    private final Accounts accounts;
    private final Friends friends;
    private final Village village;

    FriendController(Accounts accounts, Friends friends, Village village) {
        this.accounts = accounts;
        this.friends = friends;
        this.village = village;
    }

    @GetMapping("/api/friends")
    ResponseEntity<List<Friends.Friend>> list(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        long self = accounts.require(token, Role.PLAYER).id();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(friends.of(self));
    }

    /** Only for whoever is in the village, or the names of all accounts could be read one by one. */
    @PutMapping("/api/friends/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @PathVariable long id) {
        long self = accounts.require(token, Role.PLAYER).id();
        if (id == self) {
            throw new Refusal(HttpStatus.CONFLICT, "self");
        }
        if (!village.present().contains(id)) {
            throw new Refusal(HttpStatus.NOT_FOUND, "not-here");
        }
        friends.add(self, id);
    }

    @DeleteMapping("/api/friends/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@CookieValue(name = AccountController.COOKIE, defaultValue = "") String token,
        @PathVariable long id) {
        friends.remove(accounts.require(token, Role.PLAYER).id(), id);
    }
}
