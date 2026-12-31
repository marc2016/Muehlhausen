package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.info.BuildProperties;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Keeps what admins and moderators changed, and for a shorter time what players did with
 * their accounts and when they were in the village. The names come from the accounts, as
 * long as there are any. Mail addresses and what players write in the chat never stand here.
 */
@Component
class AdminLog {

    record Entry(long id, Instant at, String area, String actor, String action, String target, String detail) {
    }

    private static final Set<String> AREAS = Set.of("admin", "account", "village", "server");
    private static final int DAYS = 180;
    /** For what players do. */
    private static final int PLAYER_DAYS = 30;

    private final JdbcClient database;
    private final BuildProperties build;

    AdminLog(JdbcClient database, BuildProperties build) {
        this.database = database;
        this.build = build;
    }

    /** An admin or a moderator changed something. Without an actor it was a script with the admin code. */
    void add(Account actor, String action, Long target, String detail) {
        insert("admin", actor == null ? null : actor.id(), action, target, detail);
    }

    /** Players did something with their own account. */
    void player(Account account, String action, String detail) {
        insert("account", account.id(), action, null, detail);
    }

    /** Somebody, who need not be its player, did something to an account. */
    void somebody(String action, Account target) {
        insert("account", null, action, target == null ? null : target.id(), null);
    }

    /** Somebody came into the village. Returns the number of the entry, unless the account is gone. */
    Optional<Long> visit(long account) {
        return database.sql("""
            insert into admin_log (area, actor_id, action) select 'village', id, 'visit' from account where id = ?
            returning id
            """).param(account).query(Long.class).optional();
    }

    /** So many minutes the visit has lasted by now. */
    void lasted(long entry, long minutes) {
        database.sql("update admin_log set detail = ? where id = ?").param(String.valueOf(minutes)).param(entry).update();
    }

    @EventListener(ApplicationReadyEvent.class)
    void started() {
        insert("server", null, "start", null, build.getVersion());
    }

    private void insert(String area, Long actor, String action, Long target, String detail) {
        database.sql("insert into admin_log (area, actor_id, action, target_id, detail) values (?, ?, ?, ?, ?)")
            .param(area).param(actor).param(action).param(target).param(detail).update();
    }

    /** The newest entries before the one with this number, of one area or all, and about whoever has this in their name. */
    List<Entry> before(long id, String area, String search, int count) {
        if (!area.isEmpty() && !AREAS.contains(area)) {
            throw new Refusal(HttpStatus.BAD_REQUEST, "filter");
        }
        return database.sql("""
            select l.*, actor.name as actor, target.name as target from admin_log l
            left join account actor on actor.id = l.actor_id left join account target on target.id = l.target_id
            where l.id < :id and (:area = '' or l.area = :area) and (:part = ''
                or position(:part in actor.name_key) > 0 or position(:part in target.name_key) > 0)
            order by l.id desc limit :count
            """).param("id", id).param("area", area).param("part", Accounts.key(search.replace("\0", "")))
            .param("count", count)
            .query((row, number) -> new Entry(row.getLong("id"), row.getObject("at", OffsetDateTime.class).toInstant(),
                row.getString("area"), row.getString("actor"), row.getString("action"), row.getString("target"),
                row.getString("detail")))
            .list();
    }

    /** What a player did goes with their account. */
    void forget(long account) {
        database.sql("delete from admin_log where area <> 'admin' and (actor_id = :id or target_id = :id)")
            .param("id", account).update();
    }

    @Scheduled(fixedRate = 1, timeUnit = TimeUnit.DAYS)
    void forgetOld() {
        database.sql("""
            delete from admin_log
            where at < now() - case when area in ('admin', 'server') then :days else :player end * interval '1 day'
            """).param("days", DAYS).param("player", PLAYER_DAYS).update();
    }
}
