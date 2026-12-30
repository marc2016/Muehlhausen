package app.muehlhausen;

import org.springframework.boot.info.BuildProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Tells which build of the server is running. */
@RestController
class InfoController {

    record Info(String name, String version, String commit) {
    }

    private final Info info;

    InfoController(BuildProperties build) {
        this.info = new Info(build.getName(), build.getVersion(), build.get("commit"));
    }

    @GetMapping("/api/info")
    Info info() {
        return info;
    }
}
