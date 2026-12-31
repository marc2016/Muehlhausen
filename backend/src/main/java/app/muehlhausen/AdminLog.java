package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Keeps what admins and moderators changed. The names come from the accounts, as long as there are any. */
@Component
class AdminLog {

    record Entry(long id, Instant at, String actor, String action, String target, String detail) {
    }

    private static final int DAYS = 180;

    private final JdbcClient database;

    AdminLog(JdbcClient database) {
        this.database = database;
    }

    void add(Account actor, String action, Long target, String detail) {
        database.sql("insert into admin_log (actor_id, action, target_id, detail) values (?, ?, ?, ?)")
            .param(actor.id()).param(action).param(target).param(detail).update();
    }

    /** The newest entries that are older than the one with this number. */
    List<Entry> before(long id, int count) {
        return database.sql("""
            select l.*, actor.name as actor, target.name as target from admin_log l
            left join account actor on actor.id = l.actor_id left join account target on target.id = l.target_id
            where l.id < ? order by l.id desc limit ?
            """).param(id).param(count)
            .query((row, number) -> new Entry(row.getLong("id"), row.getObject("at", OffsetDateTime.class).toInstant(),
                row.getString("actor"), row.getString("action"), row.getString("target"), row.getString("detail")))
            .list();
    }

    @Scheduled(fixedRate = 1, timeUnit = TimeUnit.DAYS)
    void forgetOld() {
        database.sql("delete from admin_log where at < now() - ? * interval '1 day'").param(DAYS).update();
    }
}
