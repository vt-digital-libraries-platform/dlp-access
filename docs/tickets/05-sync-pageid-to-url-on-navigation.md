# 05: Update `?pageID` as the user moves through pages (deferred)

**What to build:** When a user moves between pages in Mirador (thumbnail strip, arrows, keyboard), the address bar updates to `?pageID=<current page>` so that copying the URL shares the page they are on. Deliberately deferred out of the initial deep-link work to keep that change small.

Proposed approach:

- Subscribe to the Mirador viewer instance's redux store and watch the window's current canvas.
- Map the current canvas ID back to its 1-based position in the manifest's default canvas order.
- Write it with `history.replaceState` (not `pushState`) so paging does not flood browser history.
- Normalize the parameter name to `pageID` when writing (drop `pageid`/`page` aliases from the URL).

Open questions to settle before starting:

- Should page 1 write `?pageID=1` or remove the parameter entirely?
- Should the React Router location be updated (so components reading the location see the change) or only the raw history?
- In book view, which canvas of a spread is written — the left/first?
- Should GA record a pageview/event on page change?
- Unsubscribe/cleanup on Mirador re-initialization and unmount (ties into ticket 03's stale-init handling).

**Blocked by:** 02 — Open the IIIF viewer on a given page with `?pageID=N`

**Status:** deferred

- [ ] Paging in Mirador updates `?pageID` in the address bar without adding history entries
- [ ] Reloading the updated URL opens the same page
- [ ] Open questions above are resolved and recorded in this ticket
