# Design System — FRIEND LOCK

Reference: supplied mobile mockup. Dark charcoal stage, white floating cards, vivid
portraits, oversized bold headings, pill-shaped controls, restrained gradients.

## Colour tokens (`src/theme/colors.ts`)

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#E84AAE` | Main buttons, selected states |
| `primaryDark` | `#C92F91` | Pressed states |
| `secondary` | `#8B5CF6` | Violet accents |
| `accentCyan` | `#27C6E8` | Highlight details |
| `accentCoral` | `#FF6B5A` | Special badges |
| `background` | `#34343B` | Main dark background |
| `backgroundSecondary` | `#454550` | Secondary dark surfaces |
| `backgroundElevated` | `#555664` | Elevated dark surfaces |
| `surface` | `#FFFFFF` | Cards |
| `surfaceSecondary` | `#F4F3F7` | Light backgrounds / inputs |
| `textPrimary` | `#24232B` | Text on light surfaces |
| `textSecondary` | `#777581` | Secondary text |
| `textOnDark` | `#FFFFFF` | Text on dark surfaces |
| `textMuted` | `#B7B5C0` | Muted dark-background text |
| `primarySoft` | `#FCE9F4` | Tinted icon bubbles on white cards |
| `success` | `#22C58B` | Online dots, success |
| `warning` | `#F5B942` | Warnings |
| `error` | `#EF5350` | Errors, destructive actions |
| `errorSoft` | `rgba(239,83,80,0.12)` | Destructive button fill (dark stage) |
| `errorBorder` | `rgba(239,83,80,0.45)` | Destructive button border |
| `info` | `#38A9E8` | Info |

Derived tokens: `border`, `borderDark`, `overlay`, `overlayStrong`, `scrim`,
`surfaceMuted`. Gradients: `gradients.brand` (pink→violet), `gradients.sunset`
(coral→pink), `gradients.cyan`, `gradients.cardOverlay` (photo legibility).

## Radius (`src/theme/radius.ts`)

`sm 14` (small cards / inputs) · `md 16` (buttons) · `lg 22` (main cards) ·
`xl 28` (sheets) · `pill 999`.

## Spacing (`src/theme/spacing.ts`)

Scale `4, 8, 12, 16, 20, 24, 32, 40`. `screenX = 20` horizontal screen padding,
`screenBottom = 24`. Tab bar height `64` + safe area.

## Typography (`src/theme/typography.ts`)

**Plus Jakarta Sans** (`@expo-google-fonts/plus-jakarta-sans`), loaded once in
`src/app/_layout.tsx`:

| Style | Font | Size / line height |
|---|---|---|
| `display` | ExtraBold 800 | 34 / 40 |
| `h1` | Bold 700 | 28 / 34 |
| `h2` | Bold 700 | 22 / 28 |
| `h3` | SemiBold 600 | 18 / 24 |
| `body` | Regular 400 | 15 / 22 |
| `bodyStrong` | SemiBold 600 | 15 / 22 |
| `caption` | Medium 500 | 13 / 18 |
| `label` | Bold 700 | 12 / 16, +0.4 tracking |
| `button` | Bold 700 | 16 / 20 |

## Components

- **PrimaryButton** — brand gradient pill (radius 16), 56px tall, loading spinner, pressed scale.
- **IconButton** — circular, variants `solid` (gradient), `surface` (white), `glass` (translucent on photos), `ghost` (dark).
- **ProfileCard** — white frame + 22 radius photo, bottom gradient overlay, name/age, bio,
  up to 3 interest pills, distance pill, floating like button.
- **Chip** — filter / interest pill, selected = pink fill, supports emoji/avatar.
- **SearchBar** — white rounded input with inline pink filter button.
- **Avatar** — `expo-image` circle with optional white ring + online dot.
- **GenderPicker** — three equal options (Male / Female / Other); selected option gets the
  pink border + 12% pink fill, used in profile setup and edit profile.
- **ConversationRow / LikeCard / RoomCard** — white cards, 14–22 radius, pressed opacity.
- **Tab bar** — icon-only, `background` fill matching the stage, curved 22px top corners:
  inactive icons white, active icon pink.
- **Wallet pill** — Profile header (`₹` balance); opens a top-up sheet with demo amounts only
  (payments are not connected).
- **EmptyState** — icon, title, hint, optional action.

## Motion

RN `Animated` only (no Reanimated): splash logo scale/fade, staggered card entrance,
discover card like/pass slide-out, button press scale. Durations 160–420 ms.
