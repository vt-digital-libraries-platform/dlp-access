# 03: Make page deep links work in the 3D/2D viewer and when Mirador restarts

**What to build:** Page deep links (`?pageID=N` and aliases) work everywhere the Mirador viewer is used, including `3d_2diiif` records where Mirador is shown alongside a 3D model, and stay correct when Mirador re-initializes.

- `3d_2diiif` records honour the requested page with the same rules as ticket 02.
- Whenever Mirador re-initializes (the record's manifest URL changes, or the 3D/2D hidden toggle flips), the requested page is resolved again (re-fetching the manifest when a page ≥ 2 is requested).
- Stale fetches are ignored: if a manifest fetch resolves after a newer initialization has started, or after the viewer has unmounted, its result is discarded and it never re-initializes Mirador with an outdated canvas.

**Blocked by:** 02 — Open the IIIF viewer on a given page with `?pageID=N`

**Status:** done (covered by `MiradorViewer.test.js`; not checked in a browser)

**Progress from 02:** `MiradorViewer` is shared, so `3d_2diiif` records already honour `?pageID` on first mount. A pending pre-fetch is already discarded when a re-init (`componentDidUpdate`) or unmount happens first (`initGeneration` counter). What remains: re-resolving the requested page on re-init, which `componentDidUpdate` currently does without `canvasId`.

- [x] A `3d_2diiif` record with `?pageID=2` shows the second canvas when the 2D view is displayed
- [x] Toggling between 3D and 2D keeps the requested page
- [x] Navigating between records (manifest URL change) does not apply a canvas from the previous record's manifest
- [x] A slow fetch that completes after unmount or after a newer init does not re-initialize Mirador
