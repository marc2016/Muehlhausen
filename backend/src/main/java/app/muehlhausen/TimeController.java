package app.muehlhausen;

import app.muehlhausen.Accounts.Role;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Lets admins set the time and the weather in the village, for everybody. */
@RestController
class TimeController {

    /** The season or null, what the clocks shall show now or null for the real time, and the length of a day. */
    record Wish(String season, Long start, Integer dayMinutes) {
    }

    /** The weather or null if it shall change by itself, and for how long or null for good. */
    record WeatherWish(String kind, Integer minutes) {
    }

    private final Accounts accounts;
    private final VillageTime time;
    private final Village village;

    TimeController(Accounts accounts, VillageTime time, Village village) {
        this.accounts = accounts;
        this.time = time;
        this.village = village;
    }

    @PutMapping("/api/time")
    ResponseEntity<VillageTime.News> set(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @RequestBody Wish wish) {
        accounts.require(token, Role.ADMIN);
        if (wish.dayMinutes() == null || !VillageTime.valid(wish.season(), wish.start(), wish.dayMinutes())) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "time");
        }
        time.set(wish.season(), wish.start(), wish.dayMinutes());
        village.sendTime();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(time.news());
    }

    @PutMapping("/api/weather")
    ResponseEntity<VillageTime.News> setWeather(
        @CookieValue(name = AccountController.COOKIE, defaultValue = "") String token, @RequestBody WeatherWish wish) {
        accounts.require(token, Role.ADMIN);
        if (!VillageTime.validWeather(wish.kind(), wish.minutes())) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "weather");
        }
        time.setWeather(wish.kind(), wish.minutes());
        village.sendTime();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(time.news());
    }
}
