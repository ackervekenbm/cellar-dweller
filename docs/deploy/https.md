# HTTPS and a host name

Part of the [deployment guides](README.md).

Optional. With HTTPS, the **Copy the question** button on the Add page works
from your phone, and the browser is happier to add the app to the home screen.
Any reverse proxy works: point it at the app's port.

## Set `ORIGIN` to the new address

```
ORIGIN=https://cellar-dweller.example.home
```

Then restart (`docker compose up -d`). `ORIGIN` must match what the browser
shows: `http` or `https`, the name, and the port if there is one. **When it
doesn't, pages still open but nothing can be saved**: a notice on the page links
to the right address, and a form is answered with
`Cross-site POST form submissions are forbidden`
([troubleshooting.md](troubleshooting.md)).

## Rules for any proxy

- **Pass the original `Host` on.** The app only answers to `localhost`, IP
  addresses and the host name in `ORIGIN`; any other name gets a `403`. That
  stops a hostile website from pointing its own name at your server (DNS
  rebinding), and it only works with the real `Host`. Caddy passes it by
  itself; nginx needs `proxy_set_header Host $host;`.
- **Allow uploads of 10 MB**, for photos. nginx stops at 1 MB unless you set
  `client_max_body_size 10m;`.
- **Give it its own host name or port**, not a sub-path such as
  `https://host/cellar-dweller/`.
- **Keep the name inside your home network or VPN.** The app has no login
  ([why](README.md#keep-it-on-your-home-network)).
- **Close the direct port.** With the proxy on the same Docker network, drop
  `ports:` from the compose file. With the proxy installed on the host itself,
  in front of the container, publish the port to that machine only:
  `"127.0.0.1:8188:3000"`. For bare Node, set `HOST=127.0.0.1`.

## Examples

Caddy, in a container on the same Docker network as `cellar-dweller` (for bare Node
on the same machine: `reverse_proxy 127.0.0.1:8188`):

```
cellar-dweller.example.home {
  reverse_proxy cellar-dweller:3000
}
```

nginx, on the same machine as the app, inside your TLS `server` block:

```nginx
location / {
  proxy_pass http://127.0.0.1:8188;
  proxy_set_header Host $host;
  client_max_body_size 10m;
}
```
