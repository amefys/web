# amefys-web

Public-facing site + release distribution for [AMEFYS](https://amefys.com).

- **Website**: `index.html` (deployed to GitHub Pages, served at https://amefys.com).
- **Installer downloads**: GitHub Releases on this repo. The macOS DMG and
  Windows NSIS EXE are produced by the `amefys` source repository and pushed
  here automatically when a `v*` tag lands there, via a GitHub App with
  Contents write access.

## Layout

```
index.html              Site root.
CNAME                   Custom domain pin (amefys.com).
.github/workflows/
  pages.yml             Deploy index.html → GitHub Pages on push to main.
```

Releases here are populated by the upstream `amefys` repo's release workflow.
Do not push DMG / EXE assets manually — let the CI add them so the auto-
update channel (latest.yml / latest-mac.yml emitted by electron-builder)
stays consistent.

## Local preview

```sh
python3 -m http.server 8000  # then open http://localhost:8000
```

## Changelog page (`changelog.html`)

`changelog.html` is the user-facing release history. Keep it in sync with
every release cut in the `amefys` repo:

1. Stable or beta tag pushed upstream → add an `<article class="release">`
   at the top (add `beta` class for pre-releases), written for players, not
   commit messages: what is new, what is fixed, anything they must know.
2. Update the two channel cards (current stable / current beta version) and
   the "最近更新" date in the hero.
3. When a beta graduates to stable, fold its entries into the stable entry
   and move the `tag-latest` badge.

Download links stay channel-relative (`/dl/...`, `/dl/beta/...`) so they
never need editing.

## Studio page (`_studio/`) is amefys.cn only

Paddle (card and PayPal checkout on amefys.com) rejected the domain on 2026-12-27 because it
offered consulting, which its acceptable use policy does not allow on a selling domain. So
amefys.com no longer serves the page: its source lives in `_studio/`, and GitHub Pages builds
this repo with Jekyll, which does not publish directories that start with an underscore (the
same reason `_generator/` is not on the site — so never add a `.nojekyll`). The mainland mirror
(`scripts/cn/mirror-site.ts` in the `amefys` repo) publishes `_studio/` as amefys.cn's `studio/`,
and every link to it sits in a `<template data-edition="cn">` so only amefys.cn shows it. `tests/paddle-policies.test.cjs`
fails if a link to the page shows up on the global site again. The same policy forbids selling
donations or sponsorship through Paddle: keep the Paddle checkout for Pro only.

## Guestbook (`guestbook.html`, `en/guestbook.html`)

Waline client + a self-hosted worker (`waline.amefys.com`, see the
`waline-worker` repo). Two local scripts patch the client:

- `assets/waline-captcha.js` — drops the previous Turnstile widget before each
  submit, otherwise the second submit hangs on Cloudflare's "already rendered".
- `assets/waline-turnstile-prewarm.js` — runs the Turnstile challenge on page
  load and hands the cached token to Waline on submit. Without it a comment
  takes 15–40s to post from mainland China, because the client only starts the
  challenge after the click.

**The mainland site has no guestbook** (2026-11-10, for the filing review: the
filing does not cover a public UGC channel). `scripts/cn/mirror-site.ts` in the `amefys` repo leaves
`guestbook.html` out of amefys.cn, strips the nav / footer rows that point at it, and
**fails the mirror on any page that still mentions `guestbook.html`** — so a page that
tells readers to leave a message needs an edition block instead, as `donate.html`,
`refund.html` and `changelog.html` now do:

```html
<p><span data-edition="global">…去<a href="guestbook.html">留言板</a>说一声。</span><template data-edition="cn">…发邮件到 <a href="mailto:amefys@gmail.com">amefys@gmail.com</a> 说一声。</template></p>
```

Rules when touching either file:

1. **Bump the `?v=` in both pages.** Cloudflare serves this site with
   `cache-control: max-age=14400`, so returning visitors keep the old file for
   four hours otherwise — a broken submit path would stay broken for them.
2. **Never pre-define `window.turnstile`**, and never load Cloudflare's
   `api.js` with `async`/`defer` — both break the client in ways that only
   show up on submit (hang, or an `alert()` about `turnstile.ready()`).
3. Run `npm test` (`tests/waline-*.test.cjs`) and verify on the live site, not
   just localhost: the Turnstile site key only accepts amefys.com.

## Top navigation (`assets/mobile-nav.*`, `assets/nav-more.*`)

Every full-nav page loads four shared files from absolute paths, so the bar
behaves identically on `/`, `/en/`, `/packs/`, `/guides/…`:

- `mobile-nav.css` / `mobile-nav.js` — the hamburger panel. It takes over at
  **≤1080px**, the width of `.nav-inner` itself: below that the English link
  list no longer fits on one line, so the bar collapses instead of wrapping.
- `nav-more.css` / `nav-more.js` — the **更多 / More** dropdown that holds the
  tail of the menu (常见问题 / 关于 / 捐助 · FAQ / About / Donate). Hover and
  `:focus-within` open it in CSS; the click path sets `data-open` so it works
  on touch. Inside the hamburger panel the dropdown flattens back into plain
  rows, so mobile users still see all three entries.

Rules when touching them:

1. **Bump the `?v=` on every page that loads the file** — Cloudflare serves
   this site with `cache-control: max-age=14400`.
2. Adding a nav entry means checking the bar at ~1085px (the narrowest desktop
   layout) in both languages; English labels are the ones that overflow first.
3. Generated pages (`heroes/`, `items/`) carry a shorter nav emitted by
   `_generator/build.mjs` — update `nav()` there too, then re-run the build.

## Player groups (`#community` on the homepage)

Three chips under the hero buttons — QQ group, WeChat account, 123pan mirror.
Mouse: hovering a chip floats its card (no layout shift); touch: a tap opens
it in the flow; keyboard: focus shows it, Esc hides. `assets/community.json` is the
single source; `scripts/community-qr.mjs` decodes a screenshot, re-encodes each
link as a small PNG data URI (4-module quiet zone, whole px per module, padded
to one 208px tile) and rewrites the cards between `<!-- community:start -->`
and `<!-- community:end -->`. Never edit the cards by hand.

**The floating card must be able to spill past the hero.** It is taller than the
room left under the chips, so `.hero` (inline CSS in `index.html`) must not set
`overflow: hidden`/`clip`: clipping cut the card's buttons and note off behind
`#features-v2` (fixed 2026-12-08). `tests/community.test.cjs` guards it.

**The WeChat card is a personal account code, not a group code** (2026-12-08):
`assets/community.json` stores `kind: "account"` and no `expires`, so the card
carries no 「M 月 D 日前有效」 line and no expired placeholder — nothing to rotate.
To swap it, run the command below on the QR from 微信 →「我的二维码」(needs
`brew install zbar imagemagick` and `npm install` once):

```sh
npm run community -- wechat ~/Downloads/my-wechat-qr.png   # u.wechat.com → account code
npm run community -- wechat shot.png --expires 2026-10-30  # weixin.qq.com/g/ → group code
```

A group code still works: `kind: "group"` plus `expires` brings back the 7-day
label, and past that date the page hides the code by itself and points to the QQ
group, so a missed rotation never shows a dead code. `npm run community --
--check` exits 1 when `index.html` is stale. Same command with `qq` / `pan`
and a screenshot or URL for the other two.

## Donate page (`donate.html`, `en/donate.html`)

WeChat tip QR (`assets/qr-tip.png`, generated from `tip.url` in
`assets/community.json`: `npm run community -- tip <screenshot|wxp://…>`,
with the logo in the middle — needs `rsvg-convert`; the script refuses to
write a code that zbar cannot read back) is
currently the only live channel — Buy Me
a Coffee is not set up, so nothing should link to it. The page also states that
a tip is a voluntary gift, not a purchase; keep that wording when editing.
