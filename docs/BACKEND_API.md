# Backend API (Laravel) — implemented

The backend lives in [`backend/`](../backend) and is part of this repository. The app
talks to it through `src/services/api/client.ts` whenever `EXPO_PUBLIC_API_BASE_URL` is
set; without that variable every service falls back to `src/data/mock.ts`.

- Base path: `/api`, JSON.
- Auth: `Authorization: Bearer <sanctum token>`; tokens are stored in SecureStore on the
  device (`expo-secure-store`).
- Full endpoint table and setup steps: [`backend/README.md`](../backend/README.md).
- No API secrets, LiveKit API secret or WhatsApp token ever ship in the app bundle.

## Auth
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/auth/otp/send` | `{ phone }` | `{ requestId, expiresIn, isMock, code? }` (`code` only in local/testing) |
| POST | `/api/auth/otp/verify` | `{ phone, code }` | `{ token, userId, phone, profileComplete, user }` |
| POST | `/api/auth/demo` | – | Demo session used by the Skip buttons |
| POST | `/api/auth/logout` | – | `{ message }` |
| DELETE | `/api/auth/account` | – | Deletes account + tokens |

## Profiles & safety
| Method | Path | Notes |
|---|---|---|
| GET/PATCH | `/api/me` | Current profile; accepts `name, age, bio, city, gender, interests, photoUrl` |
| POST | `/api/me/photo` | multipart `photo` |
| GET | `/api/users/{id}` | Public profile |
| GET | `/api/blocked` | Block list |
| POST/DELETE | `/api/users/{id}/block` | Block / unblock |
| POST | `/api/users/{id}/report` | `{ reason, details?, block? }` |

## Discover, likes & matches
| Method | Path | Notes |
|---|---|---|
| GET | `/api/discover` | `q`, `gender`, `online`, `interests` (comma list), `lat`, `lng`, `radius`, `page` |
| POST | `/api/likes` | `{ userId, action: "like" \| "pass" \| "favourite" }`; reciprocal likes create a match |
| GET | `/api/likes` | `type=received \| sent \| matches` |
| GET | `/api/favourites` | Saved profiles |

## Chat
| Method | Path | Notes |
|---|---|---|
| GET | `/api/conversations` | List with unread counts and last message |
| POST | `/api/conversations` | `{ userId }` — opens or creates |
| GET | `/api/conversations/{id}` | Conversation + messages |
| DELETE | `/api/conversations/{id}` | Remove + block |
| GET | `/api/conversations/{id}/messages?before=` | Paginated history |
| POST | `/api/conversations/{id}/messages` | `{ kind, text?, imageUrl?, durationSec? }` |
| POST | `/api/conversations/{id}/read` | Mark incoming messages read |
| POST | `/api/conversations/{id}/typing` | `{ typing }` |

The app polls `GET /api/conversations/{id}` every 5 seconds while a chat is open. A
websocket (Laravel Reverb + `MessageSent`) is the next step; the typing endpoint is ready
for that broadcast.

## Calls & live rooms
| Method | Path | Notes |
|---|---|---|
| GET | `/api/calls/history` | Call log |
| POST | `/api/calls/token` | `{ kind: "audio"\|"video"\|"room", roomName? }` → LiveKit token; `503` + `{ configured: false }` when keys are missing |
| POST | `/api/calls/log` | `{ userId, type, direction, status?, durationSec?, roomName? }` |
| GET/POST | `/api/live/rooms` | List / host |
| GET | `/api/live/rooms/{id}` | Detail |
| POST | `/api/live/rooms/{id}/join` | `{ room, livekit: { token, url, roomName } \| null, configured }` |
| POST | `/api/live/rooms/{id}/leave` | Decrement listeners |

## Notifications, devices & wallet
| Method | Path | Notes |
|---|---|---|
| GET | `/api/notifications` | In-app feed |
| GET | `/api/notifications/unread-count` | Badge count |
| POST | `/api/notifications/read` | `{ ids? }` |
| POST/DELETE | `/api/devices` | Register/remove FCM/APNs token |
| GET | `/api/wallet` | Balance + transactions |
| POST | `/api/wallet/topup` | `{ coins, reference? }` — idempotent by reference; **no Play verification yet** |

## Service seam in this repo

| Mobile file | Talks to |
|---|---|
| `src/services/api/client.ts` | `fetch` wrapper, bearer token, SecureStore, mock fallback |
| `src/services/auth/authService.ts` | `/auth/*` + session restore from `/me` |
| `src/services/users/userService.ts` | `/me`, `/users/*`, `/blocked` |
| `src/services/discover/discoverService.ts` | `/discover`, `/likes` |
| `src/services/chat/chatService.ts` | `/conversations/*` |
| `src/services/calls/callService.ts` | `/calls/*` |
| `src/services/live/liveService.ts` | `/live/*` |
| `src/services/notifications/notificationService.ts` | `/notifications/*` |
| `src/services/wallet/walletService.ts` | `/wallet` |
