# 02: Open the IIIF viewer on a given page with `?page=N`

**What to build:** A user can link to a specific page of a multi-image IIIF record by adding a page number to the Archive page URL, e.g. `/archive/<id>?page=5`. Mirador opens directly on that page. Without the parameter the page behaves exactly as it does today (first image).

Decided behaviour:

- **Meaning:** `page` is a 1-based page number. Page N is the Nth canvas in the manifest's default order (IIIF v2 `sequences[0].canvases`, IIIF v3 `items`); ranges/structures are ignored. In book view, Mirador shows the spread containing that canvas.
- **Parameter name:** `page` is the only accepted name (case sensitive); `pageID` and `pageid` are ignored. If its value is invalid, fall back to page 1.
- **Invalid values** (non-numeric, 0, negative, greater than the page count): silently open page 1.
- **Resolution strategy:** only when a valid page number is requested (including `page=1`, since the manifest may name a start canvas), fetch the manifest before initializing Mirador, resolve the Nth canvas ID, and pass it as the window's `canvasId` so there is no flash of page 1. While fetching, the viewer area stays empty at its normal size (no spinner). With no parameter or an invalid value, no pre-fetch happens and Mirador initializes exactly as today.
- **Failure:** if the pre-fetch fails (network/CORS/bad JSON) or the canvas can't be resolved, initialize Mirador without `canvasId` (page 1) and at most log a `console.warn`.
- **Precedence over site config:** a page from the URL overrides any `canvasId` provided by the site's Mirador `windowObjects` options.
- Canvas lookup handles both IIIF v2 and v3 manifests itself rather than relying on Mirador internals.

**Blocked by:** 01 — Make Archive page URL handling work with a query string

**Status:** done (Cypress spec written but not yet run: no local dev server/backend was available, so whether `cv65x38f` has ≥ 2 canvases is unconfirmed; the spec asserts that canvas 2 exists before checking selection)

- [x] `/archive/<multi-page-id>?page=2` opens Mirador on the second canvas
- [x] `?pageID=2` and `?pageid=2` are ignored (page 1)
- [x] `page` of `abc`, `0`, `-1`, `1.5`, or greater than the page count opens page 1 with no user-visible error
- [x] No parameter or `page=1` triggers no extra manifest fetch and behaves exactly as before
- [x] A failed pre-fetch falls back to page 1
- [x] URL page wins over a site-configured `canvasId`
- [x] Unit tests cover the query-param parser (precedence, invalid values, 0/negative) and the canvas lookup (v2 and v3 manifests, out-of-range)
- [ ] Cypress spec in the archive media views suite visits a multi-page record with `?page=2` and asserts the second canvas is selected (confirm the chosen record actually has ≥ 2 canvases)
