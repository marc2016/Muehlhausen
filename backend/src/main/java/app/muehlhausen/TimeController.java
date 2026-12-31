package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import app.muehlhausen.Accounts.Role;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Lets admins set the time in the village, for everybody. */
@RestController
class TimeController {

    /** The season or null, what the clocks shall show now or null for the real time, and the length of a day. */
    record Wish(String season, Long start, Integer dayMinutes) {
    }

    private final Accounts accounts;
    private final VillageTime time;
    private final Village village;
    private final AdminLog log;

    TimeController(Accounts accounts, VillageTime time, Village village, AdminLog log) {
        this.accounts = accounts;
        this.time = time;
        this.village = village;
        this.log = log;
    }

    @GetMapping("/api/time")
    ResponseEntity<VillageTime.News> get(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token) {
        accounts.require(token, Role.MODERATOR);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(time.news());
    }

    @PutMapping("/api/time")
    ResponseEntity<VillageTime.News> set(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @RequestBody Wish wish) {
        Account self = accounts.require(token, Role.ADMIN);
        if (wish.dayMinutes() == null || !VillageTime.valid(wish.season(), wish.start(), wish.dayMinutes())) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "time");
        }
        time.set(wish.season(), wish.start(), wish.dayMinutes());
        village.sendTime();
        log.add(self, "time", null, null);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(time.news());
    }
}
