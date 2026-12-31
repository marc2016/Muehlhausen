package app.muehlhausen;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/** Opens the connection that the players on the map share. */
@Configuration
@EnableWebSocket
@EnableScheduling
class OnlineConfig implements WebSocketConfigurer {

    private final Village village;

    OnlineConfig(Village village) {
        this.village = village;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Without accounts there is nothing a foreign page could misuse, and the
        // usual check fails behind a proxy that ends TLS.
        registry.addHandler(village, "/api/play").setAllowedOriginPatterns("*");
    }
}
