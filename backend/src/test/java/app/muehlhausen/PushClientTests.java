package app.muehlhausen;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.security.interfaces.ECPublicKey;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;

@SpringBootTest
class PushClientTests {

    @Autowired
    PushClient client;

    @Autowired
    JdbcClient database;

    @Autowired
    Mailer mailer;

    @Test
    void asksThePushServiceToPassItOn() throws Exception {
        AtomicReference<String> heard = new AtomicReference<>();
        HttpServer service = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        service.createContext("/", exchange -> {
            var headers = exchange.getRequestHeaders();
            heard.set(exchange.getRequestMethod() + " " + headers.getFirst("TTL") + " "
                + headers.getFirst("Content-Encoding") + " " + exchange.getRequestBody().readAllBytes().length + " "
                + headers.getFirst("Authorization").replaceAll("t=[\\w.-]+", "t="));
            exchange.sendResponseHeaders(201, -1);
            exchange.close();
        });
        service.start();
        try {
            byte[] key = PushCrypto.point((ECPublicKey) PushCrypto.newKeys().getPublic());
            int status = client.send(new PushClient.Device("http://localhost:" + service.getAddress().getPort() + "/a",
                key, new byte[16]), new byte[10], Duration.ofMinutes(1));
            assertThat(status).isEqualTo(201);
            // The salt, the sizes, the key, the text with its mark and the seal.
            assertThat(heard.get()).isEqualTo("POST 60 aes128gcm " + (16 + 5 + 65 + 11 + 16) + " vapid t=, k="
                + client.publicKey());
        } finally {
            service.stop(0);
        }
    }

    @Test
    void theKeyStaysTheSameAfterARestart() {
        assertThat(new PushClient(database, mailer).publicKey()).isEqualTo(client.publicKey());
    }
}
