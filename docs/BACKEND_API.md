# Backend API contract (Laravel) — preparation

The mobile app is frontend-only. Everything below is what `src/services/*` will call once
the Laravel backend exists. Until then each service returns `src/data/mock.ts`.

Rules:
- No API secrets, LiveKit API key/secret or push server keys inside the app.
- Auth uses a bearer token from the Laravel API; the LiveKit token is minted per call.
- All endpoints under `/api`, JSON, `Authorization: Bearer <token>`.

## Auth
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/auth/otp/send` | `{ phone }` | `{ requestId, expiresIn }` |
| POST | `/api/auth/otp/verify` | `{ phone, code, requestId }` | `{ token, user, profileComplete }` |
| POST | `/api/auth/logout` | – | `204` |
| DELETE | `/api/auth/account` | `{ reason? }` | `204` |

## Profiles
| Method | Path | Notes |
|---|---|---|
| GET | `/api/me` | current user |
| PATCH | `/api/me` | name, bio, city, interests, birthdate |
| POST | `/api/me/photo` | multipart profile photo |
| GET | `/api/users/{id}` | public profile |
| GET/POST | `/api/me/blocked` / `/api/users/{id}/block` | block list |
| POST | `/api/users/{id}/report` | `{ reason, details }` |

## Discover
| Method | Path | Notes |
|---|---|---|
| GET | `/api/discover?q=&interests=&online=&page=` | paginated profiles + `commonInterests` |
| POST | `/api/likes` | `{ userId, action: "like" \| "pass" \| "favourite" }` |
| GET | `/api/likes?type=received\|sent\|matches` | like lists |
| GET | `/api/favourites` | saved profiles |

## Chat
| Method | Path | Notes |
|---|---|---|
| GET | `/api/conversations` | list with unread counts |
| GET | `/api/conversations/{id}/messages?before=` | paginated |
| POST | `/api/conversations/{id}/messages` | text / image / voice |
| POST | `/api/conversations/{id}/read` | mark read |
| WS | `/broadcasting` | Laravel Reverb/Echo — `MessageSent`, `Typing`, `MessageRead` |

## Calls & live rooms
| Method | Path | Notes |
|---|---|---|
| POST | `/api/calls/token` | `{ roomName, kind: "audio"\|"video"\|"room" }` → short-lived LiveKit token |
| POST | `/api/calls/{id}/end` | call history entry |
| GET | `/api/calls/history` | past calls |
| GET | `/api/live/rooms` | rooms + categories |
| POST | `/api/live/rooms/{id}/join` | `{ token, roomName, participants }` |
| POST | `/api/live/rooms` | host a room |
| POST | `/api/devices` | FCM/APNs device token registration |

## Notifications
| Method | Path | Notes |
|---|---|---|
| GET | `/api/notifications` | in-app list |
| POST | `/api/notifications/read` | `{ ids? }` |

## Service seam in this repo

| Mobile file | Replaced by |
|---|---|
| `src/services/api/client.ts` | `fetch` wrapper with base URL + bearer token |
| `src/services/auth/authService.ts` | `/auth/*` |
| `src/services/users/userService.ts` | `/me`, `/users/*` |
| `src/services/discover/discoverService.ts` | `/discover`, `/likes` |
| `src/services/chat/chatService.ts` | `/conversations` + Reverb socket |
| `src/services/live/liveService.ts` | `/live/*`, `/calls/*` |
| `src/services/notifications/notificationService.ts` | `/notifications` |
