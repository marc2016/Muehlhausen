package app.muehlhausen;

import app.muehlhausen.Accounts.Account;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import java.util.Optional;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.WebUtils;

/** Opens the connection that the players on the map share, for whoever is signed in. */
@Configuration
@EnableWebSocket
@EnableScheduling
class OnlineConfig implements WebSocketConfigurer, HandshakeInterceptor {

    private final Village village;
    private final Accounts accounts;

    OnlineConfig(Village village, Accounts accounts) {
        this.village = village;
        this.accounts = accounts;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Browsers do not send the session from a foreign page, and the usual check
        // fails behind a proxy that ends TLS.
        registry.addHandler(village, "/api/play").addInterceptors(this).setAllowedOriginPatterns("*");
    }

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
        WebSocketHandler handler, Map<String, Object> attributes) {
        Cookie cookie = WebUtils.getCookie(((ServletServerHttpRequest) request).getServletRequest(),
            AccountController.COOKIE);
        Optional<Account> account = accounts.signedIn(cookie == null ? "" : cookie.getValue());
        if (account.isEmpty()) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }
        attributes.put(Village.ACCOUNT, account.get().id());
        attributes.put(Village.NAME, account.get().name());
        attributes.put(Village.SESSION, Secrets.hash(cookie.getValue()));
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler handler,
        Exception error) {
        // Nothing is left to do.
    }
}
