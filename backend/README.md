# FRIEND LOCK API (Laravel 12)

JSON API for the Expo app in the repository root. Built with Laravel 12, Sanctum bearer
tokens and the LiveKit PHP server SDK.

## Requirements

- PHP 8.2+ with `pdo_sqlite` (default) or `pdo_mysql`
- Composer 2

## First run

```bash
cd backend
cp .env.example .env          # only if .env does not exist yet
composer install
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve --host=0.0.0.0 --port=8000
```

The API is then at `http://<your-lan-ip>:8000/api`. Use the LAN IP, not `localhost`,
so a phone on the same Wi-Fi can reach it. Windows may ask to allow PHP through the
firewall the first time.

Default database is SQLite (`backend/database/database.sqlite`) so no MySQL setup is
needed. For MySQL/MariaDB, set `DB_CONNECTION=mysql` plus the usual `DB_*` values in
`.env` and rerun the migrate/seed commands.

## Seeded demo account

| Field | Value |
|---|---|
| Phone | `9876543210` |
| OTP | any code shown by `POST /api/auth/otp/send`; in local environments the response includes `code` |
| Profile | Riya Sharma, 10 nearby people, 5 conversations, likes, call log, live rooms, wallet ₹240 |

The app's **Skip for now** buttons call `POST /api/auth/demo`, which issues a token for
this seeded account.

## Tests

```bash
php artisan test
```

19 feature tests cover OTP issue/verify, session restore, discover filters, likes and
matches, blocking, chat + unread counts, LiveKit tokens (configured and unconfigured),
call logging, live rooms, notifications, wallet idempotency and profile updates.

## Configuration

| Variable | Purpose |
|---|---|
| `APP_URL` | Base URL used to build uploaded photo URLs |
| `DEMO_PHONE` | Account returned by `POST /api/auth/demo` |
| `WHATSAPP_DRIVER` | `log` (development) or `meta` (WhatsApp Cloud API) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Meta WhatsApp Cloud API credentials |
| `WHATSAPP_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG` | Approved OTP template name/language |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | LiveKit Cloud project credentials |
| `LIVEKIT_TOKEN_TTL` | Token lifetime in seconds (default 3600) |

Full key-acquisition guide: [`../docs/KEYS.md`](../docs/KEYS.md).

## Endpoints

Every route below is under `/api`; authenticated routes need `Authorization: Bearer <token>`.

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Liveness check |
| POST | `/auth/otp/send` | `{phone}` → `{requestId, expiresIn, isMock, code?}` |
| POST | `/auth/otp/verify` | `{phone, code}` → `{token, userId, phone, profileComplete, user}` |
| POST | `/auth/demo` | Demo session for Skip buttons |
| POST | `/auth/logout` | Deletes the current token |
| DELETE | `/auth/account` | Deletes the account |
| GET/PATCH | `/me` | Current profile |
| POST | `/me/photo` | Multipart `photo` upload |
| GET | `/users/{id}` | Public profile |
| GET | `/discover` | `q`, `gender`, `online`, `interests` (comma), `lat`, `lng`, `radius`, `page` |
| POST | `/likes` | `{userId, action: like\|pass\|favourite}`; creates a match on reciprocation |
| GET | `/likes` | `type=received\|sent\|matches` |
| GET | `/favourites` | Saved profiles |
| GET/POST | `/conversations` | List / open with `{userId}` |
| GET/DELETE | `/conversations/{id}` | Detail with messages / remove + block |
| GET/POST | `/conversations/{id}/messages` | Paginated history / send `{kind,text,imageUrl,durationSec}` |
| POST | `/conversations/{id}/read` | Mark incoming messages read |
| POST | `/conversations/{id}/typing` | Store the typing flag (websocket is a later step) |
| GET | `/calls/history` | Call log |
| POST | `/calls/token` | `{kind: audio\|video\|room, roomName?}` → LiveKit token, or 503 when unconfigured |
| POST | `/calls/log` | Record a finished/missed call |
| GET/POST | `/live/rooms` | List / host a room |
| GET | `/live/rooms/{id}` | Room detail |
| POST | `/live/rooms/{id}/join` | Increments listeners, returns a LiveKit token when configured |
| POST | `/live/rooms/{id}/leave` | Decrements listeners |
| GET | `/notifications` | In-app feed |
| GET | `/notifications/unread-count` | Badge count |
| POST | `/notifications/read` | `{ids?}` — all unread when omitted |
| POST/DELETE | `/devices` | Register/remove an FCM/APNs token |
| GET | `/wallet` | Balance + transactions |
| POST | `/wallet/topup` | `{coins, reference?}` — reference is idempotent |
| GET | `/blocked` | Blocked profiles |
| POST/DELETE | `/users/{id}/block` | Block / unblock |
| POST | `/users/{id}/report` | `{reason, details?, block?}` |

## Known limits

- **Payments are not verified.** `/wallet/topup` credits coins without checking a Google
  Play purchase token. Verify server-side before using it in production.
- **Chat is REST polling**, not websockets. The app polls every 5 seconds while a
  conversation is open. Laravel Reverb + `MessageSent` events are the next step.
- **WhatsApp `log` driver** prints OTP codes to the Laravel log; it does not send
  messages. The Meta driver is implemented but needs a verified WhatsApp Business
  number and an approved template.
- **Photo uploads** go to `storage/app/public`; run `php artisan storage:link` so they
  are reachable at `/storage/...`.
- **Moderation is basic.** Reports are stored for review; there is no automated content
  moderation.
