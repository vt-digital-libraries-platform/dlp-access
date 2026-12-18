# Linking to a specific page of a IIIF record

Records shown in the Mirador (IIIF) viewer can have many pages. To send someone straight to one page, add `page` to the record's address:

```
/archive/<id>?page=N
```

For example, `https://<your-site>/archive/<id>?page=5` opens a record with the viewer on its fifth page. Without `page` the viewer opens where it normally does: the first page, unless the manifest names a start page (IIIF `startCanvas` or `start`) or the site's Mirador settings set a `canvasId` or `canvasIndex`. This document calls that the record's *opening page*.

## What the page number means

`N` is a **page number counting from 1**, in the order the pages appear in the viewer's thumbnail strip, which is the manifest's default order. It is not a canvas URI, a label printed on the page, or a folio number.

- `?page=1` is always the first page, even for a record whose opening page is another one.
- `?page=12` is the twelfth image in the strip, even if that page is labelled "p. 10" or "f. 6r".
- Leading zeros are fine: `?page=05` is page 5.

If the viewer is set to show two-page spreads (book view), it opens on the spread that contains page N.

## Parameter name

Only `page` is recognised, and the name is case sensitive. `pageID`, `pageid`, `Page` and other spellings are ignored, so a link using them opens on the record's opening page.

## When the page can't be used

The viewer quietly opens on the record's opening page, with no error message, when:

- the value is not a positive whole number, e.g. `abc`, `1.5`, `-1`, `0` or empty
- the record has fewer pages than requested, e.g. `?page=40` on a 12-page record
- the record's manifest can't be loaded to find the page

If a link opens on the wrong page unexpectedly, check the parameter name and that the number is within the record's page count.

## Which records it works for

- **Standard IIIF records** shown in the Mirador viewer (records whose manifest URL ends in `manifest.json`).
- **3D/2D records**, where a 3D model is shown alongside the Mirador viewer. The requested page is shown when the 2D view is displayed. Switching between the 3D and 2D views reloads the viewer, which reopens it on the page shown in the address bar, i.e. the page the user was on.

It has no effect on records shown in other viewers (audio, video, PDF, single images, 3D only).

## Copying the address while paging

As the user moves through pages in the viewer (thumbnail strip, arrows or keyboard), the address bar updates to show the page they are on, so copying the URL shares that page:

- Moving to page 4 of `/archive/<id>` changes the address to `/archive/<id>?page=4`.
- Moving back to the opening page removes the parameter: `/archive/<id>`. For most records that is the first page. When the opening page is another one, moving to the first page writes `?page=1`, so the link still reopens the first page.
- Other parameters in the address are kept.
- In book view, the address names the first (left) page of the spread the user moves to.

The address is replaced, not added to the browser history, so paging through a record does not fill the Back button: Back still leaves the record. The page the viewer first opens on is not written back, so a link that couldn't be used (say `?page=abc`) stays as it was until the user changes page.

Each page change is recorded in Google Analytics as an `iiif_page_change` event with the page number and the record identifier. It is not counted as a new pageview: the site sends one pageview per record, with the record's address without `?page`, so a record's pageviews are not split by page, whether the visitor arrived through a page link or paged through the record.

GA4's *enhanced measurement* can also count changes to the address as pageviews ("Page changes based on browser history events" in the web stream's settings). The site sends its own pageviews, so leave that setting off, or every page turned in the viewer is counted as a pageview.
