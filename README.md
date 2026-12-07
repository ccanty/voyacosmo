# Voyacosmo Book Club

The website for the Voyacosmo Book Club: each month we pick a country and read a book connected to it. Live at **[voyacosmo.com](https://voyacosmo.com)**.

It's a plain static site (HTML, CSS and JavaScript, no build step) hosted free on GitHub Pages. Every commit to `main` goes live in 1–2 minutes.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page: this month's pick, cover carousel, Up next, the world map with year picker and km traveled |
| `archive.html` | Every book we've read, grouped by year |
| `passport.html` | Member app (personal link `passport.html?id=…`): passport stamps, Submit Idea, and for organizers Pitches and Books |
| `add.html` | Phone-friendly manager for adding/editing books and site appearance (needs a GitHub token saved on the device) |
| `suggest.html` | Older public suggestion form; to be retired in favor of the member app |

## Data and scripts

| File | What it is |
| --- | --- |
| `books.js` | The book list (`BOOKS_RAW`). The comment at the top explains every field |
| `feed.js` | Layers book edits and confirmed picks from the Google Sheet on top of `books.js` |
| `config.js` | The Google Apps Script web app URL the member app talks to |
| `apps-script/passports.gs` | Backend for the member app. Lives in the "Voyacosmo Passports" Google Sheet (Extensions → Apps Script) |
| `sw.js` | Service worker: keeps a copy of the site on the device so it opens fast and works offline |
| `manifest.webmanifest`, `app-icon.png`, `apple-touch-icon.png` | Home Screen app settings and icons |
| `logo.webp`, `favicon.png` | Site logo and browser icon |
| `CNAME` | Custom domain for GitHub Pages |

## Adding a book

Easiest: open `voyacosmo.com/add.html` on your phone, or confirm a pitch in the member app.

By hand: edit `books.js` and add an entry to `BOOKS_RAW`:

```js
{
  title: "Invisible Cities",
  author: "Italo Calvino",
  country: "Italy",          // must match the world map's spelling, e.g. "United States of America"
  isbn: "9780156453806",     // used for the cover from Open Library
  coverId: 11712441,         // optional: Open Library cover number (faster, no rate limit)
  date: "2026-10-15",        // "YYYY-MM-DD"; decides the month it's the pick
  endDate: "",               // optional, for a book read over several months
  blurb: "One spoiler-free sentence.",
  spark: "",                 // optional: why we picked it
  event: ""                  // optional: what the club is doing for it
}
```

Separate entries with a comma. "This month's pick" updates on its own based on the dates.

## Good to know

- **Covers** come from the [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers). If a book has no cover, a designed placeholder shows instead.
- **Map** uses D3 and world-atlas from jsDelivr.
- **Seeing a change:** pages check for a newer version on every visit, so edits show right away when online. If something looks stuck, close and reopen the page. To throw away every saved copy on every device, bump `VERSION` at the top of `sw.js`.
- **Never commit** the GitHub token or member passport links. The token lives only on the phone, and member links live in the Google Sheet.
