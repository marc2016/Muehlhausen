package app.muehlhausen;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Keeps for each account whom the player has chosen as friends. */
@Component
class Friends {

    /** A friend as they are called and look now; whoever has not built a figure has none. */
    record Friend(long account, String name, Map<String, Integer> avatar) {
    }

    static final int MOST = 100;
    private static final TypeReference<Map<String, Integer>> PARTS = new TypeReference<>() {
    };

    private final JsonMapper json;
    private final JdbcClient database;
    private final TransactionTemplate transaction;

    Friends(JsonMapper json, JdbcClient database, TransactionTemplate transaction) {
        this.json = json;
        this.database = database;
        this.transaction = transaction;
    }

    List<Friend> of(long account) {
        return database.sql("""
            select a.id, a.name, v.parts from friend f join account a on a.id = f.friend_id
                left join avatar v on v.account_id = a.id
            where f.account_id = ? order by a.name_key
            """).param(account)
            .query((row, number) -> {
                String parts = row.getString("parts");
                return new Friend(row.getLong("id"), row.getString("name"),
                    parts == null ? null : json.readValue(parts, PARTS));
            }).list();
    }

    /** Adding somebody twice changes nothing. */
    void add(long account, long friend) {
        transaction.executeWithoutResult(status -> put(account, friend));
    }

    private void put(long account, long friend) {
        // Only one at a time, or two requests could both take the last place.
        database.sql("select id from account where id = ? for update").param(account).query(Long.class).optional();
        long others = database.sql("select count(*) from friend where account_id = ? and friend_id <> ?")
            .param(account).param(friend).query(Long.class).single();
        if (others >= MOST) {
            throw new Refusal(HttpStatus.CONFLICT, "friends");
        }
        // Either account may have been deleted a moment ago; then there is nothing to keep.
        database.sql("""
            insert into friend (account_id, friend_id)
            select a.id, b.id from account a, account b where a.id = ? and b.id = ?
            on conflict do nothing
            """).param(account).param(friend).update();
    }

    void remove(long account, long friend) {
        database.sql("delete from friend where account_id = ? and friend_id = ?").param(account).param(friend).update();
    }
}
