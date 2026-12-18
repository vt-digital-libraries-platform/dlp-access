## Title of Pull Request(PR) [REQUIRED]
Link to a specific IIIF page with ?page=N

## 🔗 Asana, 4Help, and Related Links [REQUIRED]
**Asana Ticket**: [Insert link]
**4Help Ticket (if applicable)**: N/A
**Other References**: `docs/iiif-page-links.md` (user guide)

## ✨ What Does This Pull Request Do?  [REQUIRED]
DLP need: users can't share a link to a specific page of a multi-page IIIF record. This PR adds `/archive/<id>?page=N`, which opens the Mirador viewer on page N. As the user moves between pages, the address bar updates, so copying the URL shares the page they're on.

## 🛠️ Summary of Changes [REQUIRED]
* **Open on a page:** `?page=N` (1-based, in thumbnail-strip order) opens Mirador on the Nth canvas. Only `page` is accepted, and the name is case sensitive. The manifest is fetched before Mirador starts, so the default page never flashes on screen. An invalid or out-of-range value, or a failed fetch, quietly opens the record where it normally opens.
* **Keep the URL in step:** moving between pages rewrites `?page` with `replaceState`, so no history entries are added. Each change sends an `iiif_page_change` GA event.
* **Opening page:** `?page` is left out only for the page Mirador opens on without it. That is usually page 1, but a manifest `startCanvas`/`start` or a site's `windowObjects` `canvasId`/`canvasIndex` can make it another page. On such a record, moving to page 1 writes `?page=1`, so the URL always reopens the page shown.
* **3D/2D records and re-inits:** the page is re-applied whenever Mirador re-initializes (a 3D/2D toggle or a record change). A manifest fetch from an earlier init is discarded, and the old viewer stops writing the URL as soon as a re-init starts.
* **GA pageviews:** `ArchivePage` sent a pageview from `render()` with the full `href`, so every re-render (related-items paging, search input) logged another pageview, and after IIIF paging it was logged under `?page=N`. It now sends one pageview per loaded record, with the URL minus its query string (`archivePageviewGATracker` in the new `src/lib/archiveHelpers.js`).
* **JSON-LD fix:** the Archive page's `url`/`collectionURL` were built with `href.replace(...)` plus a fixed-length `substring`, which broke whenever the URL had a query string or hash. They are now built from `origin + pathname` (`buildArchiveSchemaUrls` in `src/lib/archiveHelpers.js`).
* **Tests:** unit tests for `src/lib/iiifPageLinks.js` and `archiveHelpers.js`; new `MiradorViewer` tests; a Cypress spec in `archive_media_views.cy.js`.
* **Docs:** `docs/iiif-page-links.md`, linked from the README and `docs/howto.md`.
* **`.gitignore`:** `docs/` was ignored as a whole, so new docs could not be committed. Only `docs/tickets/` (local planning notes) is ignored now.

How the viewer starts and follows the page:

```text
MiradorViewer mount / manifest change / 3D-2D toggle
  stop following the old viewer
  page = ?page (null if absent or invalid)
  if page: fetch manifest -> canvasId of page N   (discarded if a newer init started)
  Mirador.viewer({ windows: [{ manifestId, canvasId }] })
  on canvas change (not the first one):
    write ?page, or drop it for the record's opening page
    GA event iiif_page_change
```

New and changed files:

```diff
 src/
 ├── components/MiradorViewer.js        # opens on ?page, follows paging
+├── components/MiradorViewer.test.js
 ├── lib/
+│   ├── iiifPageLinks.js               # parse ?page, page <-> canvas, opening page
+│   ├── iiifPageLinks.test.js
+│   ├── archiveHelpers.js              # record URL without ?page, JSON-LD URLs, GA pageviews
+│   └── archiveHelpers.test.js
 └── pages/archives/ArchivePage.js      # uses archiveHelpers.js
```

## 🧪 How Should PR Be Tested? [REQUIRED]
*Step 1:* Open a multi-page IIIF record with a page, e.g. `/archive/cv65x38f?page=2`.
*Expected:* The viewer opens on the second page, with no flash of page 1.

*Step 2:* Click through the thumbnails, then press Back.
*Expected:* The address bar shows `?page=N` for the current page, and the parameter disappears on page 1. Back leaves the record; it doesn't step through pages.

*Step 3:* Try `?page=abc`, `?page=0`, `?page=999` and `?pageID=2`.
*Expected:* Each opens on page 1 with no error shown, and the URL is left as typed until the user changes page.

*Step 4:* On a 3D/2D record, add `?page=2`, switch to the 2D view, then toggle 3D/2D.
*Expected:* The 2D view shows page 2, and still does after toggling.

*Step 5 (if a manifest with a start canvas is available):* Open the record, move to page 1, and reload.
*Expected:* The URL reads `?page=1` and the reload opens page 1, not the start canvas.

*Step 6:* With GA DebugView open, load a record, page through it, and use the related-items paging.
*Expected:* One `page_view` for the record, with `page_location` lacking `?page`, plus one `iiif_page_change` event per page turn.

*Step 7:* Run `npm test` and the `archive_media_views` Cypress spec.
*Expected:* The three new suites pass: `iiifPageLinks`, `archiveHelpers` and `MiradorViewer`, 62 tests in total. The 15 other suites that fail also fail on `main`, unchanged. The table below compares the two branches.

| | Suites | Tests |
| --- | --- | --- |
| `main` | 15 failed, 3 passed | 14 failed, 23 passed |
| this branch | 15 failed, 6 passed | 14 failed, 85 passed |

## ♿ Accessibility Testing [REQUIRED]
- [x] Does this PR change anything in the front-end? Yes, but only the page the viewer starts on and the URL. No markup or styling changes.

OS/Browser/Screen reader details: [fill in]

- [ ] Complete an axe DevTools full or partial page scans and link it here
- [ ] Keyboard navigability: Mirador keyboard paging still works and updates the URL
- [ ] Screen reader comprehension: N/A (no new elements)
- [ ] Color contrast at least WCAG AA: N/A (no visual changes)
- [ ] Accessible markup used: N/A (no new markup)
- [ ] Other accessibility testing (please describe):

## 📝 Additional Notes
* **Branch:** `whunter/feature/iiif-page-links`.
* **Dependencies:** none added.
* **Docs:** included (`docs/iiif-page-links.md`).
* **Impact on other viewers:** only the Mirador paths read `?page`: standard IIIF records and the 2D side of 3D/2D records. The other viewers ignore it, with no change in behaviour: 3D only, PDF, audio/video, Kaltura, Minerva and single images. The JSON-LD and GA pageview changes apply to every record type.
* **GA reporting:** pageviews keep the same `page_path` value as before (the record URL), so existing reports stay continuous. Before merging, check that "Page changes based on browser history events" is off in the GA4 web stream's enhanced measurement settings. If it is on, GA counts every page turn as a pageview, because the viewer rewrites the URL.
* **Known limitations:**
  * A `?page` link to a 3D/2D record opens on the 3D view; the page shows once the user switches to 2D.
  * The manifest is fetched twice when `?page` is present, once by us and once by Mirador.
  * Pages turned while a 3D-to-2D re-init is still fetching are not written to the URL.
* **Not yet verified:** the Cypress specs have not been run. They depend on live record `cv65x38f` having at least two canvases.
* **Rollback:** a two-way door. Nothing is stored and there's no migration; reverting restores the old behaviour. Links already shared with `?page` would then open on the record's first page.

## 👥 Interested Parties
@username
