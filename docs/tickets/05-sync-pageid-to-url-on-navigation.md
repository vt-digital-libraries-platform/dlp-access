# 05: Update `?pageID` as the user moves through pages (deferred)

**What to build:** When a user moves between pages in Mirador (thumbnail strip, arrows, keyboard), the address bar updates to `?pageID=<current page>` so that copying the URL shares the page they are on. Deliberately deferred out of the initial deep-link work to keep that change small.

Proposed approach:

- Subscribe to the Mirador viewer instance's redux store and watch the window's current canvas.
- Map the current canvas ID back to its 1-based position in the manifest's default canvas order.
- Write it with `history.replaceState` (not `pushState`) so paging does not flood browser history.
- Normalize the parameter name to `pageID` when writing (drop `pageid`/`page` aliases from the URL).

Decisions (settled 2026-12-12):

- **Page 1** removes the page parameter from the URL rather than writing `?pageID=1`; other query parameters are kept.
- **Only the raw history** is updated (`window.history.replaceState`); the React Router location is not, so `ArchivePage` does not re-render or re-send its pageview.
- **Book view** writes the window's current canvas, which is the first/left canvas of the spread.
- **GA** gets a custom event (`iiif_page_change`) on each page change, not a pageview.
- **Cleanup:** the store subscription is dropped when Mirador re-initializes and on unmount. The canvas Mirador opens on is not written back; only later page changes are.

**Blocked by:** 02 — Open the IIIF viewer on a given page with `?pageID=N`

**Status:** done in code; the Cypress spec is written but not yet run (no local dev server/backend). `MiradorViewer.test.js` drives a fake Mirador store, so whether real Mirador's state (one window, `windows[id].canvasId`, `manifests[id].json`) and its book-view `canvasId` behave as assumed is unconfirmed in a browser.

**Known gap:** on a site whose Mirador `windowObjects` sets a `canvasId`, returning to page 1 removes `pageID`, so a reload opens the site's configured canvas rather than page 1. No current site sets one.

- [x] Paging in Mirador updates `?pageID` in the address bar without adding history entries
- [x] Reloading the updated URL opens the same page
- [x] Open questions above are resolved and recorded in this ticket
- [ ] Cypress: clicking thumbnails on a multi-page record updates `?pageID` without growing history (written, not run)
