# 01: Make Archive page URL handling work with a query string

**What to build:** The Archive page builds several URLs from the current browser location. Today the collection URL in the JSON-LD rich schema is produced by trimming a fixed number of characters off the end of the full href, which breaks as soon as a query string is present (e.g. `/archive/abc12345?pageID=3`). Make the Archive page's URL handling robust to query strings so that page deep links (ticket 02) do not corrupt structured data:

- The schema's collection URL is built from the origin and path (not by trimming the href), so it is correct with or without a query string.
- The schema's `url` is the canonical archive URL, without the query string.
- The Google Analytics pageview keeps the full URL, query string included, so deep-link traffic is visible.

This is a prefactor: it changes no visible behaviour for URLs without a query string.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Visiting `/archive/<id>?foo=bar` produces a JSON-LD schema whose collection URL is identical to the one produced for `/archive/<id>`
- [ ] The JSON-LD schema `url` for `/archive/<id>?foo=bar` is `/archive/<id>` (absolute, no query string)
- [ ] The GA pageview `page` value still includes the query string
- [ ] Output for URLs without a query string is unchanged
