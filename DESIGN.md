# Saturday UI: how to build a Saturday screen

Saturday UI is the shared look for Saturday's own site and for apps built on Saturday: phone-first pages on violet-tinted neutrals, pill-shaped controls, and a sun rising over a rounded horizon. It is one stylesheet and one optional script, served on every Saturday host. Write plain HTML with the `sat-` classes below. Don't write your own CSS for anything this file covers.

This file is published at https://enjoysaturday.com/design.md, and every new Saturday app gets a copy as `DESIGN.md`. The stylesheet and script are at `/_saturday/ui.css` and `/_saturday/ui.js` on every app, in previews, and under `npm run dev`.

**It's the default, not a requirement.** Use it unless the owner asks for a different look or brings their own design. Then follow them: drop the kit, or keep it and layer your own CSS on its tokens. Mixing a few custom styles with the kit is fine too; just don't restyle what a `sat-` class already covers.

## 1. Include it

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <link rel="stylesheet" href="/_saturday/ui.css">
  <script src="/_saturday/ui.js" defer></script>
  <title>Juniper</title>
</head>
<body class="sat-app">
```

`class="sat-app"` on `<body>` is required: it sets the ground, the type and the focus ring. Dark mode follows the OS. Set `data-theme="light"` or `"dark"` on `<html>` only when the person chose one.

A new app's starter page has all of this. Its screens are components, where these classes go on JSX elements (`class="sat-row"`) and some behavior comes from the component instead of ui.js: see [components](https://enjoysaturday.com/docs/components.md#with-saturday-ui).

## 2. Make it yours: five accent tokens

An app changes its accent and nothing else. Set all five, for both themes, after the stylesheet:

```html
<style>
:root, [data-theme="light"] { --accent: #1fbf6a; --accent-pressed: #18a85c; --accent-text: #0a7a3f; --accent-subtle: #e3f8ec; --on-accent: #04210f; }
[data-theme="dark"] { --accent: #3ddc84; --accent-pressed: #5ae69a; --accent-text: #6ee7a4; --accent-subtle: #10301f; --on-accent: #04210f; }
@media (prefers-color-scheme: dark) { :root:not([data-theme]) { --accent: #3ddc84; --accent-pressed: #5ae69a; --accent-text: #6ee7a4; --accent-subtle: #10301f; --on-accent: #04210f; } }
</style>
```

| Preset (light / dark) | `accent` | `accent-pressed` | `accent-text` | `accent-subtle` | `on-accent` |
| --- | --- | --- | --- | --- | --- |
| Violet (default) | `#6b3cf0` / `#a58bff` | `#5a2fd6` / `#b8a3ff` | `#5a2fd6` / `#b8a3ff` | `#efe9ff` / `#261d45` | `#ffffff` / `#150a33` |
| Tangerine | `#ff7a1a` / `#ff8a33` | `#f06a0a` / `#ff9d52` | `#b34100` / `#ffad70` | `#fff0e5` / `#3a2112` | `#2a1100` / `#2a1100` |
| Lime | `#1fbf6a` / `#3ddc84` | `#18a85c` / `#5ae69a` | `#0a7a3f` / `#6ee7a4` | `#e3f8ec` / `#10301f` | `#04210f` / `#04210f` |
| Ocean | `#1a5ff0` / `#5b95ff` | `#1550cc` / `#78a8ff` | `#1552d1` / `#8fb6ff` | `#e6efff` / `#14244a` | `#ffffff` / `#06142e` |
| Rose | `#d6195a` / `#ff6b96` | `#b8124b` / `#ff8aac` | `#b8124b` / `#ff9dbb` | `#ffe8ef` / `#3d1424` | `#ffffff` / `#2e0613` |

`accent` fills (≥3:1 on `canvas`). `accent-text` is accent as text or icon (≥4.5:1 on `canvas`, `surface`, `fill`, `accent-subtle`). `on-accent` is text on the fill (≥4.5:1). Bright accents take a near-black `on-accent`.

## 3. Rules

- Design at 375 to 430px. A screen is one column with a 20px gutter (`.sat-column`); wider screens center it.
- One accent-filled button per screen, for the main action, at the bottom in thumb reach. Pair it with `--secondary` or `--ghost`.
- A home screen opens with the Sunroof, once. Inner screens use an app bar with a back link.
- Everything you press is a pill. Cards are `radius-lg`. Prefer a 1px `line` border to a shadow.
- Sentence case everywhere. Buttons start with a verb and name the outcome ("Book a table").
- No emoji in the interface. Icons are 24px outlines, 2px stroke, round caps, `currentColor`, always with a label or an `aria-label`.
- Dialogs, menus and pickers are bottom sheets. Never `alert()`, `confirm()` or `prompt()`.
- Set `inputmode`, `autocomplete` and `enterkeyhint` on every input. Input text is 16px.
- Motion is quick: presses spring, sheets slide. Don't add fades to page content.
- Status colors always come with a word or an icon.

## 4. Tokens

Use a token when you need a value: `var(--canvas)`.

- Color: `canvas` (page), `surface` (cards, lists), `surface-raised` (sheets), `fill` / `fill-pressed`, `ink`, `ink-muted`, `ink-faint` (placeholders, timestamps), `line`, `line-strong` (control borders), `inverse` / `on-inverse`, `scrim`, the five accent tokens, `focus`, and `success`, `warning`, `danger` each with a `-subtle` ground.
- Space: `space-1` 4px, `-2` 8, `-3` 12 (between rows or cards), `-4` 16, `-5` 20 (the gutter), `-6` 24 (between sections), `-8` 32, `-10` 40, `-12` 48, `-16` 64.
- Radius: `radius-xs` 6 (badges), `-sm` 10, `-md` 14 (inputs), `-lg` 20 (cards), `-xl` 28 (sheets, the horizon), `-full`.
- Type classes: `display-xl` (Sunroof), `display` (screen title), `title-lg`, `title`, `headline`, `body`, `body-strong`, `label`, `body-sm`, `caption`, `eyebrow`, `tab`. Headlines are Bricolage Grotesque (`--font-display`), the rest Figtree (`--font-sans`), code `--font-mono`.
- Motion: `duration-fast` 120ms, `-base` 220ms, `-slow` 360ms, `easing-out`, `easing-spring`.

## 5. Components

### Sunroof (home screens)

```html
<section class="sat-sunroof">
  <p class="sat-sunroof__eyebrow">Juniper · Open till 3</p>
  <h1 class="sat-sunroof__title">Your Saturday table</h1>
  <p class="sat-sunroof__lede">Brunch, patio seats, no waiting.</p>
</section>
<div class="sat-sunroof__sheet"> …the rest of the screen… </div>
```

Keep the sun. To line the words and the sun up with a centered column on wide screens, wrap the band's content in `<div class="sat-column sat-sunroof__inner">` and the sheet's in `<div class="sat-column">`.

### App bar and tab bar

```html
<header class="sat-appbar">
  <a class="sat-appbar__back" href="/">…back icon…Plans</a>
  <div class="sat-appbar__title">Order details</div>
  <button class="sat-iconbtn" aria-label="More">…</button>
</header>

<nav class="sat-tabbar">
  <a class="sat-tab" href="/" aria-current="page"><span class="sat-tab__pill">…icon…</span>Home</a>
  <a class="sat-tab" href="/plans"><span class="sat-tab__pill">…icon…</span>Plans</a>
</nav>
```

Use `.sat-appbar__spacer` in place of a missing side so the title stays centered, and `.sat-appbar--tinted` above a Sunroof. Three to five tabs, always with labels. From 900px wide the same markup becomes a sidebar on the left, with the app's icon and name on top and, signed in, Profile, Switch account and Sign out at the bottom. Write the tabs once and don't add those yourself; `<body data-tabs="bottom">` keeps it at the bottom. Put the tab bar last, directly in `<body>` and not inside a wrapper, so it stays at the bottom of the window on short pages and tall screens too; hide it on a flow that needs focus.

### Screen layout

```html
<main class="sat-main"><div class="sat-column sat-body">
  <header class="sat-pagehead">
    <p class="sat-pagehead__eyebrow">Optional</p>
    <h1 class="sat-pagehead__title">People</h1>
    <p class="sat-pagehead__lede">One line on what this screen is for.</p>
  </header>
  <section class="sat-section">
    <h2 class="sat-list__header">In your space</h2>
    <div class="sat-list">…</div>
    <p class="sat-help">A note under the group.</p>
  </section>
</div></main>
```

`.sat-body` spaces sections by 24px. Helpers: `.sat-stack` (column, `--gap`), `.sat-cluster` (wrapping row), `.sat-spread` (ends apart), `.sat-grid` (cards side by side when there is room), `.sat-grow`, `.sat-muted`, `.sat-small`, `.sat-mono`, `.sat-num`, `.sat-sr` (screen readers only).

### Buttons

`<button class="sat-btn">` is the primary. Modifiers: `--secondary`, `--ghost`, `--danger`, `--dangerous` (a quieter destructive choice), `--surface` (on a tinted ground), `--sm`, `--block`, `--icon`. An icon-only button in a bar is `.sat-iconbtn` with an `aria-label`. Stack block buttons in `.sat-actions`.

### Lists

```html
<div class="sat-list">
  <a class="sat-row sat-row--lead" href="/plans/1">
    <span class="sat-row__lead">…icon or letter…</span>
    <span class="sat-row__body"><span class="sat-row__title">Brunch at Juniper</span><span class="sat-row__sub">Sat · 11:30 AM</span></span>
    <span class="sat-row__trail"><span class="sat-badge sat-badge--success">Confirmed</span>…chevron…</span>
  </a>
  <label class="sat-row"><span class="sat-row__body"><span class="sat-row__title">Remind me</span></span><input type="checkbox" class="sat-switch" checked></label>
</div>
```

A chevron means the row navigates; a switch or `.sat-check` toggles in place. One tappable thing per row, except people: wrap the avatar and body in `<a class="sat-row__link" href="…their profile…">` so tapping someone always opens their profile, and keep buttons like Remove in the trail. `--round` on the lead, or `.sat-avatar`, for people. `.sat-row--wrap` lets long text wrap. An empty `.sat-list` hides itself, and a `.sat-empty` right after a list shows only while the list is empty.

### Forms

```html
<form class="sat-form" action="/api/bookings" method="post" data-submit data-done="Booked">
  <label class="sat-field">
    <span class="sat-field__label">Email</span>
    <input class="sat-input" name="email" type="email" inputmode="email" autocomplete="email" enterkeyhint="done" required>
    <span class="sat-field__error"></span>
    <span class="sat-field__help">We only use it for your booking.</span>
  </label>
  <button class="sat-btn sat-btn--block">Book a table</button>
</form>
```

`<select class="sat-input">` and `<textarea class="sat-input">` work the same way. `.sat-affix` wraps an input with fixed text before or after it.

### Chips

```html
<div class="sat-chips" role="group" aria-label="Kind">
  <button class="sat-chip" type="button" aria-pressed="true">Door code</button>
  <button class="sat-chip" type="button" aria-pressed="false">Wi-Fi</button>
</div>
```

For filters and choices. The row scrolls sideways only, keeps its full height, and runs to both edges of the page column, sheet or card it sits in. That is all built in, so:

- Put it on its own line, straight in the column, sheet, form or card. Don't wrap it in a box with its own padding or `overflow`.
- Never set `overflow`, `height`, `margin` or `padding` on `.sat-chips`, and don't build your own scrolling pill row.
- If your own container has side padding, set `--gutter` on it to that padding (`style="--gutter: 24px"`), and the row reaches its edges.
- For a few short choices that should all show at once, use `.sat-chips sat-chips--wrap`.

### Cards, badges, notices, empty states

```html
<div class="sat-card">…</div>                      <!-- --tinted for one promo per screen -->
<span class="sat-badge sat-badge--success">Live</span>   <!-- --accent --warning --danger -->
<div class="sat-notice" role="status">…icon…<p>Saved.</p></div>   <!-- --warning --danger -->
<div class="sat-empty"><span class="sat-empty__icon">…icon…</span>
  <strong class="sat-empty__title">No plans yet</strong>
  <p class="sat-empty__text">Book something and it shows up here.</p>
  <a class="sat-btn" href="/book">Book a table</a></div>
```

Don't nest cards. Badges aren't tappable.

### Sheets

```html
<button class="sat-btn" data-open="cancel">Cancel booking</button>

<dialog class="sat-sheet" id="cancel" aria-labelledby="cancel-t">
  <div class="sat-sheet__grabber"></div>
  <h2 class="sat-sheet__title" id="cancel-t">Cancel this booking?</h2>
  <p class="sat-sheet__body">Juniper will release your table.</p>
  <div class="sat-sheet__actions">
    <button class="sat-btn sat-btn--danger sat-btn--block">Cancel booking</button>
    <button class="sat-btn sat-btn--secondary sat-btn--block" data-close>Keep it</button>
  </div>
</dialog>
```

It is a bottom sheet on phones and a centered dialog from 720px. Swipe down, the scrim and Escape close it.

### Also

- `.sat-seg`: a segmented control of links or buttons for views of one screen; mark the current one `aria-current="page"` or `aria-pressed="true"`.
- `details.sat-menu` with a `.sat-iconbtn` summary and `.sat-menu__items`: a small dropdown.
- `.sat-avatar` (`--lg`, `--xl`): initials, with an optional `<img>` on top.
- `.sat-chat` of `.sat-bubble` (`--user` for the person) and a sticky `.sat-composer`.
- `.sat-code`: text someone copies.
- `<div class="sat-cal">` around one or two `<input type="date">`: a month picker; two inputs pick a range. `data-min`, `data-max` and `data-off="2026-12-24/2026-12-26,…"` block days.
- Sizes and variants: `.sat-column--narrow` (480px, forms) and `--wide`, `.sat-stack--lg`, `.sat-section__title`, `.sat-card__title`, `.sat-card--raised` (shadow instead of a border), `.sat-btn--quiet` (muted text button), `.sat-input--sm` (a small pill `<select>`), `.sat-empty--plain` (no border), `.sat-seg--inline` (sized to its content), `.sat-sunroof--plain` (less top space).
- `.sat-divider`: a rule with a word in the middle ("or").
- `.sat-field--error` on a field shows its error state; `.sat-field__help--error` and `--ok` tint a help line.

## 6. ui.js

Pages work without it. With it:

| Write | What happens |
| --- | --- |
| `data-open="id"` / `data-close` | Opens or closes a `<dialog class="sat-sheet">`. Also `ui.sheet.open(id)`, `ui.sheet.close(id)`. |
| `<form data-submit action method>` | Sends the fields as JSON (`data-method` sets a verb a form can't, like `PATCH` or `DELETE`), spins the button, shows `{ "error", "field" }` from the response under that field, toasts `data-done`, closes its sheet, fires `ui:done` / `ui:fail`. `data-reload` reloads after. |
| `<form data-busy>` | An ordinary full-page form whose button spins while the next page loads. |
| `data-confirm="Tap again to delete"` | Asks for a second tap before the click goes through. |
| `data-copy="text" data-copied="Link copied"` | Copies and toasts. On an `<a href>`, `data-copied-open="Open Gemini"` adds a button to the toast that opens the link. |
| `ui.toast(text, { tone: 'danger', action, onAction })` | A toast above the tab bar. |
| `ui.busy(button, true)` | Spins and disables a button. |
| `.sat-tabbar` or `.sat-seg` links to `#id` of `.sat-panel` siblings | Switches panels in place; `ui.tab(id)`, event `ui:tab`. |
| `ui.watch('/api/x', draw, { el, live, error })` | A screen that keeps itself current. Calls `draw(data, { cached })` at once with this device's last copy, then again only when the data really differs: after the first fetch, after a `ui.change` or `ui.save`, when the person comes back to the app or back online, and on the `saturday.live` topic (or topics) named in `live`. Stops by itself when `el` leaves the page or `data-instant` swaps it; returns `stop()`. `error(response)` runs if there's nothing to show, or the server later says no (401, 403, 404). |
| `ui.cached('/api/x', draw)` | The one-time version: draws this device's copy at once, then fetches and draws again only if the answer changed. Returns a promise of the fresh data. |
| `ui.cached.warm(['/api/y', '/api/z'])` | Fetches other tabs' data in the background once the first screen is up, so their first tap draws from the cache too. |
| `ui.change({ url, edit, draw, send })` | An optimistic change: runs `edit(data)` on the copy of `url` and shows it now, then `send()` (a `fetch`), then refreshes from the server. If the request fails, only that change comes off, others still saving stay, and a toast says why. `edit` can run more than once, so make temporary ids outside it. Leave out `draw` when a `ui.watch` already shows that `url`. Give `send` as `{ method, url, body, what }` to work offline, with `also: { [address]: data }` for the screen of a thing it makes. |
| `ui.save(send)` | Any other write (a form, or one that waits for the server): runs `send()` and passes its answer or error on. Reads that left before it finished can't put old data back, and watched screens refresh after it. |
| `send: { method, url, body, what }` | In `ui.change`, or as `ui.save({ … })`: say what to send instead of sending it, and it works offline. It's kept on the device, sent in order when there's a connection, and run once however often it's sent. `ui.change` resolves to `'queued'` and `ui.save` to a 202 with `{ queued: true }` when it has to wait. `what` ("Add Lamp") names it in the list people see. `offline: false` for what only the server can decide. |
| `<form data-submit data-offline="Add a dish">` | The same for a form. `ui:done` fires with `{ queued: true }`. |
| `ui.sync` | What's waiting and what was refused: `state()`, `on(fn)`, `retry(id)`, `discard(id)`. ui.js already shows both, in a pill above the tab bar; `<body data-sync="off">` hides it for an app that draws its own. `--sat-sync-bottom` moves it. |
| `ui.cache.get(url)` / `ui.cache.set(url, data)` | Read or replace a copy, e.g. with the new state a save returned. Anything watching it redraws. |
| `ui.query.client` | The TanStack Query client underneath, for what the helpers don't cover (`ui.query.key(url)` gives its key). |
| `document.startViewTransition(draw)` | Screens that slide when opened and on Back can call it as usual. After a swipe back the phone has already slid the screen, so ui.js runs `draw` without a second animation. Load ui.js on every screen that uses view transitions, and don't slide screens any other way on `popstate`. |
| `<body data-instant>` | For apps whose pages are drawn on the server: links between them swap the page in place from copies fetched ahead (`.sat-tabbar` and `.sat-seg` links, the first `a.sat-row`s, and anything about to be tapped), then update quietly. Page scripts run on every visit, so attach listeners to elements in the page, not to `document`; `ui:page` fires after each swap. `data-full` on a link opts it out; `data-fresh` drops the copies, for links that change what other pages show. |

**Data runs on TanStack Query**, built into ui.js, so there's nothing to install and no framework needed. Asks for the same data at the same moment share one request, a server hiccup is tried again, and copies are kept per person (put `data-uid="<uid>"` on `<body>`), capped, and forgotten on sign-out, a 401/403 or a different person signing in. Use these helpers for every read of the app's own `/api` routes. Don't write another cache or `fetch` wrapper with its own copies around them, and never clear the cache after a write: the next tab would wait for the network.
