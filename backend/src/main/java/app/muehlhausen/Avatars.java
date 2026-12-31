package app.muehlhausen;

import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps the figure of each account: a small number for each of its parts. The games know
 * what the parts and numbers stand for, so new ones need no change here.
 */
@Component
class Avatars {

    private static final int MAX_PARTS = 24;
    private static final int MAX_NUMBER = 99;
    private static final Pattern PART = Pattern.compile("[a-zA-Z]{1,12}");
    private static final TypeReference<Map<String, Integer>> PARTS = new TypeReference<>() {
    };

    private final JsonMapper json;
    private final JdbcClient database;

    Avatars(JsonMapper json, JdbcClient database) {
        this.json = json;
        this.database = database;
    }

    Optional<Map<String, Integer>> of(long account) {
        return database.sql("select parts from avatar where account_id = ?").param(account)
            .query(String.class).optional().map(parts -> json.readValue(parts, PARTS));
    }

    void set(long account, Map<String, Integer> avatar) {
        if (avatar == null || avatar.isEmpty() || avatar.size() > MAX_PARTS
            || !avatar.entrySet().stream().allMatch(part -> isPart(part.getKey(), part.getValue()))) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "avatar");
        }
        // The account may have been deleted a moment ago; then there is nothing to keep.
        database.sql("""
            insert into avatar (account_id, parts)
            select id, cast(:parts as json) from account where id = :id
            on conflict (account_id) do update set parts = excluded.parts
            """)
            .param("id", account).param("parts", json.writeValueAsString(avatar)).update();
    }

    private static boolean isPart(String name, Integer number) {
        return PART.matcher(name).matches() && number != null && number >= 0 && number <= MAX_NUMBER;
    }
}
