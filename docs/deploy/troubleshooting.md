# Troubleshooting

Part of the [deployment guides](README.md). Where to find the logs:
[operations.md](operations.md#logs).

## Saving and opening

| Symptom | Fix |
|---|---|
| "You opened Cellar Dweller at a different address, and saving only works at …", or `Cross-site POST form submissions are forbidden` | `ORIGIN` is not the address in your browser. Set it to exactly what you type, `http` or `https` and port included, and run `docker compose up -d`. If it still says `localhost`, the link in the notice won't work from your phone: that is the same fix |
| Nothing saves, and `ORIGIN` is not set at all (plain `docker run`, bare Node) | Set it. Without it the app assumes `https` and refuses forms sent over `http` |
| `Unknown host name. Set ORIGIN to the address you open Cellar Dweller with.` (HTTP 403) | You used a host name that is not the one in `ORIGIN`. Change `ORIGIN`, or use the IP address to look around. Behind a proxy, check that it [passes `Host`](https.md#rules-for-any-proxy) |
| There is no **Copy the question** button | Browsers allow it only over HTTPS or on `localhost`. Select the text and copy it, or [set up HTTPS](https.md) |

## Photos

| Symptom | Fix |
|---|---|
| "Not saved. Payload Too Large", or a plain page saying `413 Payload Too Large` | With JavaScript off, a photo over 10 MB is refused like this. Turn JavaScript on (the browser then shrinks photos) or pick a smaller one. With every photo: `BODY_SIZE_LIMIT=10M` is missing, or your proxy allows too little ([https.md](https.md#rules-for-any-proxy)) |
| "The photo is too large: at most 3 MB." | The same, for a photo between 3 and 10 MB with JavaScript off |

## Barcodes and prices

The log names the site and says why it failed.

| Symptom | Fix |
|---|---|
| "No barcode found in that photo" | Hold the phone closer, flat in front of the bars, in good light. Or type the digits under **Barcode** and the name yourself |
| "Nobody knows barcode …" | It is in neither database. Type the name: Cellar Dweller remembers the barcode for next time |
| "No answer from …" when searching prices | That site is down, slow or changed. The other results are still good. `unknown page` in the log on every search means the site changed: [open an issue](https://github.com/ackervekenbm/cellar-dweller/issues) |
| Nothing found | Use fewer words: the name without the brewery, or the other way round |
| "The exchange rate could not be looked up" | Try again later, or type the value in euros |

## The monthly message

The log shows `Telegram answered`, a status number and Telegram's short reason,
never the request (it holds your token). A failed message is tried again after
10 minutes.

| Symptom | Fix |
|---|---|
| No message, and **Settings** says **Not set up** | Set both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, then `docker compose up -d` |
| `Could not reach Telegram` | Check the server's internet connection and DNS. The app tries again after 10 minutes |
| `Telegram answered 401`, or `404` | The token is wrong or not complete. Copy it from BotFather again |
| `Telegram answered 400` or `403` | The chat id is wrong, or you have not pressed **Start** in your bot (or blocked it) |
| No message and nothing in the log | It comes on the 1st, from `REMINDER_HOUR` in `TZ`, and only if a beer is past its date or gets there within 60 days. The month you first start the app is skipped |
| The same message twice | Rare: Telegram got it but its answer was lost, so it was sent again |
| The link in the message does not open | It is your `ORIGIN`, which usually works only at home |

## Starting

| Symptom | Fix |
|---|---|
| The app stops at once with `REMINDER_HOUR must be a whole hour from 0 to 23` | Use a number such as `9`, without quotes or `:00` |
| The app stops at once with `TZ must be a time zone such as Europe/Brussels` | Use a name from [this list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) |
| The app stops with `The database in … is from a newer version of Cellar Dweller` | You went back to an older image. Run the newer one again, or [restore the backup](operations.md#backups) made before the upgrade |
| The app stops with `Invalid ORIGIN` | It must start with `http://` or `https://` |
| The container restarts with `SqliteError: unable to open database file` or `attempt to write a readonly database` | The data folder can't be handed to uid 1000: it is on NTFS/exFAT/FAT, or on a read-only mount. The log line starting with `cellar-dweller: could not give` says which folder. Move it to a Linux filesystem |
| **Pull** is denied | The package is private on GitHub. Its owner can make it public (Packages → cellar-dweller → Package settings) |
