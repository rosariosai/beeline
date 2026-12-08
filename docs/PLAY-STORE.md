---
source: claude
date: 2026-12-08
updated: 2026-12-08
status: draft
type: reference
summary: Draft Google Play listing for Beeline (titles, descriptions, data safety answers, content rating, release checklist).
tags: [beeline, android, google-play, store-listing]
---
# Google Play listing (draft)

Upload `beeline-<version>.aab` (see [ANDROID.md](ANDROID.md)). A new personal Play developer account must run a closed test with 12 testers for 14 days before it can publish to production.

## Texts
- **App name (30):** Beeline: Bookmark Dashboard
- **Short description (80):** Your bookmarks as one-tap tiles. Private: nothing leaves your phone.
- **Full description:**

Beeline turns your bookmarks into a clean dashboard of one-tap tiles.

- Groups with colours and emoji, tabs, tags and instant search
- A Preferred row for the sites you open most
- Press and hold a tile for its menu; keep holding and drag to reorder
- Hide bookmarks or groups, until a date or for good
- Your own icons: upload a picture, crop it, or use a built-in glyph
- Import a backup from the Beeline desktop extension (Chrome, Brave, Firefox) or a bookmarks HTML file, and export a backup any time
- Light and dark themes

Private by design: no account, no ads, no tracking, no server. Your bookmarks stay in the app's private storage on this phone.

## Data safety form
- Data collected: **none**. Data shared: **none**. No account. No analytics or ads SDK.
- Data is not sent off the device; the only network use is opening the websites you tap.
- Permission in the manifest: INTERNET only.
- Privacy policy URL: https://github.com/rosariosai/beeline/blob/main/docs/PRIVACY.md

## Content rating and category
- Category: Productivity. Content rating questionnaire: no violence, no user-generated content shared with others, no ads: expected Everyone.
- Target audience: 18 and over (adult utility app) to avoid the Families policy.

## Graphics needed
- Icon 512x512 (`design/pwa/512.png`), feature graphic 1024x500, at least 2 phone screenshots (use the emulator or a phone, dark and light).

## Checklist
- [ ] Play Console account and app created (package `io.github.rosariosai.beeline`)
- [ ] Play App Signing enabled; upload key backed up
- [ ] Listing, data safety, content rating, target audience filled in
- [ ] Closed test with 12 testers for 14 days
- [ ] Production release
