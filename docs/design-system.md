# Cipher design system: Neo-Brutalist / Editorial Pop

One light theme (dark mode was removed). Canonical tokens and component classes live in `app/globals.css`; component classes sit in `@layer components`, so Tailwind utilities can override them. Routes, API payloads, permissions and data bindings are unchanged by the redesign.

## Tokens

- **Canvas:** `--canvas #FFFFFF` (main surfaces), `--paper #FAF9F6` (rails, inputs, quiet fills), `--ink #111111`, `--ink-muted #525252`.
- **Accents:** `--lime #D4F354` (primary actions, active nav, voted/leading poll option), `--yellow #FFE14D` (active tabs, highlights, dialog header strips, OP/HOT pills), `--lavender #C9A7FF` (polls, profile banner), `--sky #A8D8FF` (channel pills, info), `--pink #FFB8D0` (questions, secondary highlight), `--hot #FF2E7E` (stickers only), `--charcoal #191919` (Hot Index, landing spotlight).
- **Lines and shadows:** `--line` is `2px solid ink`. Hard offset shadows only: `--shadow-sm` 2px (tags, keycaps), `--shadow-md` 3px (buttons, active nav), `--shadow-lg` 4px (cards, rail modules), `--shadow-xl` 6px (dialogs, hero deck, spotlight). No blur, no soft shadows, no gradients except the `.highlight` marker.
- **Radii:** 12px controls, 16px cards and dialogs, 24px large showcase panels, pills fully rounded.
- **Type:** Instrument Serif (`--ff-serif`, `font-serif`) for view titles, hero, profile names, pull quotes and big numbers, always at weight 400. Plus Jakarta Sans (`--ff-sans`) for body and UI. JetBrains Mono (`--ff-mono`, `font-mono`) for channel tags, timestamps, counters, keycaps, eyebrows and badges. Font variables are set on `<html>` so the `:root` tokens resolve.
- **Tones:** `data-tone="lime|peach|lavender|sky|sun|rose|neutral"` sets `--tone-fill` and `--tone-soft` for chips, type badges, composer tabs and banners.

## Press physics

Pressable classes (`btn-primary`, `btn-secondary`, `btn-dark`, `btn-pill`, `icon-btn`, `card-action`, `poll-choice`, `sort-tab`, `segmented__option`, `template-btn`, `view-link`, `channel-pill`, `back-btn`, `round-add`, …) set a resting shadow offset `--sh`. Hover moves them by `-1px, -1px` and grows the shadow by 1px; active presses them by `2px, 2px` onto a 1px shadow. Reduced motion disables the movement.

## Layout

- **App shell:** a 240px paper left rail (brand, Views, Channels, profile card), a white center column and a 310px paper right rail. Both rails are `sticky top-0 h-dvh`. There is no top bar. The right rail hides below 1280px; the left rail becomes the mobile capsule nav and drawer below 1024px.
- **Center column:** a sticky control strip (sort tabs, search with `/` keycap, `+ New Post` with `N` keycap) above `.feed-body` (max 672px) holding `.stream` cards with 20px gaps.
- **Views:** `PageHeader` renders a serif title, subtitle and right-aligned action; pass `strip` for the full-bleed bordered variant used on Polls.
- **Composer:** a single `ComposerDialog` (Post / Question / Poll, channel select, poll options, `#tags`), opened by `N`, `+ New Post`, the profile prompt bar and the mobile `+`. Tags are appended to the text, so the server keeps parsing hashtags from content. New items flow into `uiStore.createdItems`.

## Honesty rules

- Landing metrics show the live user count from the database, never an invented number. Pull quotes are labelled "illustrative", and the hero deck cards are labelled "Sample".
- The landing verify modal checks the address shape, then the supported-branch pattern (`iiitnEmailPattern`), and hands off to the existing `/signup?email=` OTP flow. Handles are chosen at signup; the modal shows an example alias only.
- Polls display only confirmed API state. Public handles are pseudonyms; accounts stay linked to an institute email, so don't promise complete anonymity.

## Accessibility

Focus is a 2px ink outline with a 3px offset. Selected navigation uses `aria-current` with a fill and a shadow. Filter tabs expose pressed or selected state. Dialogs use Radix for focus trapping and Escape. Key controls keep 32–44px targets, and the layout has no horizontal scroll at 390px.

## Local review

`CIPHER_BUILD_DIR=.next-review node node_modules/next/dist/bin/next dev --port 3100` runs an isolated review server alongside another Next instance.
