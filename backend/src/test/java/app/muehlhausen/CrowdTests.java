package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.json.JsonMapper;

/** How many places one account may take. */
class CrowdTests {

    private final Avatars avatars = mock(Avatars.class);
    private final Village village = new Village(new JsonMapper(), mock(VillageTime.class), avatars, mock(Marks.class),
        mock(Chat.class), mock(Friends.class), new Balls(), mock(Plots.class), new Loads(),
        mock(Accounts.class), mock(Pushes.class), 7);
    private int last;

    private WebSocketSession connect(long account) throws Exception {
        when(avatars.of(account)).thenReturn(Optional.empty());
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getId()).thenReturn("s" + ++last);
        when(session.getAttributes()).thenReturn(new HashMap<>(Map.of(Village.ACCOUNT, account)));
        when(session.isOpen()).thenReturn(true);
        village.afterConnectionEstablished(session);
        return session;
    }

    @Test
    void oneAccountPlaysOnSeveralDevicesButDoesNotFillTheVillage() throws Exception {
        for (int i = 0; i < Village.MAX_PER_ACCOUNT; i++) {
            verify(connect(1), never()).close(any());
        }
        verify(connect(1)).close(Village.TOO_MANY);
        verify(connect(2), never()).close(any());
        verify(connect(3), never()).close(any());
        verify(connect(4)).close(Village.FULL);
    }

    @Test
    void aLostConnectionMakesRoomForTheNextOfItsPlayer() throws Exception {
        WebSocketSession lost = connect(1);
        for (int i = 1; i < Village.MAX_PER_ACCOUNT; i++) {
            connect(1);
        }
        Map<?, ?> players = (Map<?, ?>) ReflectionTestUtils.getField(village, "players");
        ReflectionTestUtils.setField(players.get("s1"), "lastHeard", System.nanoTime() - 30_000_000_000L);

        verify(connect(1), never()).close(any());
        verify(lost).close(CloseStatus.SESSION_NOT_RELIABLE);
        assertThat(players).hasSize(Village.MAX_PER_ACCOUNT);
    }
}
