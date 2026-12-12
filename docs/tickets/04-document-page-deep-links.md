# 04: Document page deep links for users and editors

**What to build:** A user/editor-facing guide at `docs/iiif-page-links.md` explaining how to link to a specific page of a IIIF record.

Cover:

- The URL form: `/archive/<id>?pageID=N`
- Aliases `pageid` and `page`, and the precedence `pageID` > `pageid` > `page`
- That N is a 1-based page number in the manifest's default canvas order (not a canvas URI or label)
- Fallback: invalid, out-of-range, or failed-to-resolve values open the first page silently
- That it works for standard IIIF records and 3D/2D records
- That the URL does not yet update as the user pages through (see ticket 05)

**Blocked by:** 02 — Open the IIIF viewer on a given page with `?pageID=N`; 03 — Make page deep links work in the 3D/2D viewer and when Mirador restarts

**Status:** ready-for-agent

- [ ] Guide exists and covers every point above with at least one example URL
- [ ] Guide is linked from the existing docs index/how-to where appropriate
