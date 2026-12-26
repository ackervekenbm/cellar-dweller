# Bare Node (from a checkout)

Part of the [deployment guides](README.md).

Run the built app directly under Node, with systemd keeping it alive. Use this
when the host already runs Node and you'd rather not add Docker.

## What you need

- **Node 22.17 or newer** and `git`. Check with `node -v`; if your
  distribution's Node is older, install a current LTS from
  [NodeSource](https://github.com/nodesource/distributions).
- **A 64-bit OS**: `node -p process.arch` must print `x64` or `arm64`
  ([why](README.md#the-contract-every-route-shares)).
- No C compiler, Python or `make`: the repo's `.npmrc` turns install scripts
  off and the SQLite library ships its binary.

## Install as a service

The checkout lives in `/opt/cellar-dweller`, the data in `/var/lib/cellar-dweller`, and a
system user `cellar-dweller` owns both.

**1. Create the service user:**

```bash
sudo useradd --system --user-group --create-home --home-dir /var/cache/cellar-dweller \
  --shell /usr/sbin/nologin cellar-dweller
sudo install -d -o cellar-dweller -g cellar-dweller /opt/cellar-dweller
```

**2. Clone and build as that user** (`-H` keeps npm's cache in its home):

```bash
sudo -u cellar-dweller -H git clone https://github.com/ackervekenbm/cellar-dweller.git /opt/cellar-dweller
sudo -u cellar-dweller -H bash -c 'cd /opt/cellar-dweller && npm ci && npm run build'
```

**3. Write the settings,** in a file only root can read, then open it and set
`ORIGIN` to [the address you will use](README.md#set-origin), e.g.
`http://<server-ip>:8188`:

```bash
sudo install -m 600 /opt/cellar-dweller/.env.example /etc/cellar-dweller.env
sudo nano /etc/cellar-dweller.env
```

**4. Write the unit:**

```bash
sudo tee /etc/systemd/system/cellar-dweller.service >/dev/null <<'UNIT'
[Unit]
Description=Cellar Dweller (beer cellar)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=cellar-dweller
Group=cellar-dweller
WorkingDirectory=/opt/cellar-dweller
EnvironmentFile=/etc/cellar-dweller.env
Environment=NODE_ENV=production
Environment=PORT=8188
Environment=DATA_DIR=/var/lib/cellar-dweller
# Without this, photos are refused.
Environment=BODY_SIZE_LIMIT=10M
# Creates /var/lib/cellar-dweller for User=, readable by it only.
StateDirectory=cellar-dweller
StateDirectoryMode=0700
ExecStart=/usr/bin/node build
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now cellar-dweller
```

Check: `curl http://127.0.0.1:8188/healthz` → `ok`, then open the address in
`ORIGIN`. After changing the settings, `sudo systemctl restart cellar-dweller`.

For the monthly Telegram message, follow
[the README](../../README.md#features-in-detail), but put both values in
`/etc/cellar-dweller.env`.

The app listens on every interface (`HOST=0.0.0.0`). Behind a
[reverse proxy](https.md) on the same machine, add `Environment=HOST=127.0.0.1`
so only the proxy reaches it.

## Updating

```bash
sudo -u cellar-dweller -H bash -c 'cd /opt/cellar-dweller && git pull && npm ci && npm run build'
sudo systemctl restart cellar-dweller
```

To roll back, `git checkout <commit>` instead of `git pull`, then build and
restart the same way.

## Logs

`journalctl -u cellar-dweller -f`.

## Next

- [https.md](https.md): a host name and HTTPS
- [operations.md](operations.md): settings and backups
- [troubleshooting.md](troubleshooting.md): when something doesn't work
- Back to the overview: [README.md](README.md)
