# Ads and promotions: how it is organised

Everything lives in the dashboard under **Ads** (owner and staff with the banners permission).

## The places an ad can show

| Place | Where visitors see it | Own promotion | Sponsored ad | Content |
|---|---|---|---|---|
| Header banner | Slim bar above the header, every page | Yes | Yes | Title, button text, link, optional small image |
| Overlay | Dims the homepage until closed | Yes | No, never | Title, text, button, photos |
| Bottom banner | Above the footer (or pinned, with a close button) | Yes | Yes (usual use) | Picture and link, or HTML ad code |
| In-page cards | Home page under the hero, Shop page above the products | Yes | Optional | Title, text, button, photos |

Every ad also has: Active on/off, optional start and end date (Nigeria time), a link, and a priority.

## Controls

- **Master switch** (owner only): Ads on/off. Off hides every ad at once, nothing is deleted.
- **Overlay frequency** (owner only): once per visit and after each sign-in, or at most every 6 hours, 12 hours, 24 hours, 3 days or 7 days. It counts from when the visitor closes it. Editing the overlay makes it show again.
- **Own or Sponsored** switch on each header and bottom ad. A sponsored header ad needs the advertiser's name and a full https:// link while it is active.
- **Priority:** the order in the list. #1 shows first. Header ads take turns in that order. The overlay shows its first live ad. The bottom banner shows its first live ad for each screen size.
- **Bottom banner device targeting:** mobile, desktop or both. A mobile ad and a desktop ad can be live at the same time.
- **Preview** on every card, drawn the way visitors will see it.

## Rules that keep it safe

- HTML ad code runs inside an isolated frame (`sandbox` without `allow-same-origin`). It cannot read your site, cookies or storage, and cannot send visitors away from the site. Only the owner can add or change ad code. Clicks inside the code are counted by the ad network, not by Starmius.
- Staff can edit ads (text, pictures, links, dates, order) but cannot use the master switch, the overlay frequency, ad code, or see what an advertiser paid.
- The amount an advertiser paid never leaves the server on public pages.
- Saving the general Settings never touches ads, and saving ads never touches Settings.
- A draft (Active off) can be saved unfinished. A live ad is checked: header sponsor needs name and link, bottom picture ad needs a picture and link, bottom code ad needs code.

## Where things are in the code

- `src/lib/banners.ts`: labels, priority helpers, frequency options, samples.
- `src/lib/validate.ts` (`parseBanners`): the rules above.
- `src/app/api/admin/banners/route.ts`: the only save route for ads (and the owner's master switch and frequency).
- `src/components/banner-slot.tsx`: picks what to show in each place, in priority order.
- `src/components/top-bar.tsx`, `banner-popup.tsx`, `bottom-banner.tsx`, `ad-frame.tsx`, `banner-view.tsx`: what visitors see.
- `src/components/admin/ads-manager.tsx`, `ad-card.tsx`, `ad-preview.tsx`: the dashboard.
