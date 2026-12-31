# Tasks

- [x] 1.1 Add `deploy/compose.yaml` and `deploy/.env.example`; verify that Compose accepts them
- [x] 1.2 Add `install.sh`; verify with `scripts/update-test.sh` that it makes the secrets and that a second run keeps settings and data
- [x] 1.3 Add `update.sh`, `backup.sh` and `restore.sh`; verify with `scripts/update-test.sh` and `scripts/backup-test.sh`
- [x] 1.4 Run both tests and shellcheck in CI, and `scripts/install-test.sh`, which installs, backs up and restores with real containers
- [x] 1.5 Write `deploy/README.md` and link it in `README.md`; verify each setting against the code
