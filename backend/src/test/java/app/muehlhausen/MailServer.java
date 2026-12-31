package app.muehlhausen;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/** A mail server that keeps what it gets, or refuses it. */
class MailServer {

    private final ServerSocket socket;
    private final BlockingQueue<MimeMessage> mails = new LinkedBlockingQueue<>();
    volatile boolean refuses;

    MailServer() {
        try {
            socket = new ServerSocket(0, 50, InetAddress.getLoopbackAddress());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        Thread.ofVirtual().start(() -> {
            while (true) {
                try (Socket client = socket.accept()) {
                    talk(client);
                } catch (Exception e) {
                    // The next one gets its turn.
                }
            }
        });
    }

    int port() {
        return socket.getLocalPort();
    }

    /** The next mail, or null when none comes. */
    MimeMessage next() throws InterruptedException {
        return mails.poll(5, TimeUnit.SECONDS);
    }

    /** Is it silent for a while? */
    boolean isSilent() throws InterruptedException {
        return mails.poll(700, TimeUnit.MILLISECONDS) == null;
    }

    void empty() {
        refuses = false;
        mails.clear();
    }

    private void talk(Socket client) throws Exception {
        var in = new BufferedReader(new InputStreamReader(client.getInputStream(), StandardCharsets.UTF_8));
        say(client, "220 test");
        String line;
        while ((line = in.readLine()) != null) {
            if (line.startsWith("RCPT") && refuses) {
                say(client, "550 no such box");
            } else if (line.equals("DATA")) {
                say(client, "354 go on");
                StringBuilder mail = new StringBuilder();
                while (!(line = in.readLine()).equals(".")) {
                    mail.append(line.startsWith(".") ? line.substring(1) : line).append("\r\n");
                }
                mails.add(new MimeMessage(Session.getInstance(new Properties()),
                    new ByteArrayInputStream(mail.toString().getBytes(StandardCharsets.UTF_8))));
                say(client, "250 kept");
            } else {
                say(client, line.startsWith("QUIT") ? "221 bye" : "250 ok");
            }
        }
    }

    private static void say(Socket client, String text) throws IOException {
        client.getOutputStream().write((text + "\r\n").getBytes(StandardCharsets.UTF_8));
    }
}
