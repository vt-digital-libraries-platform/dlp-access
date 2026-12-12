# Linking to a specific page of a IIIF record

Records shown in the Mirador (IIIF) viewer can have many pages. To send someone straight to one page, add `pageID` to the record's address:

```
/archive/<id>?pageID=N
```

For example, `https://<your-site>/archive/<id>?pageID=5` opens a record with the viewer on its fifth page. Without `pageID` the viewer opens on the first page, as usual.

## What the page number means

`N` is a **page number counting from 1**, in the order the pages appear in the viewer's thumbnail strip, which is the manifest's default order. It is not a canvas URI, a label printed on the page, or a folio number.

- `?pageID=1` is the first page (the same as leaving it off).
- `?pageID=12` is the twelfth image in the strip, even if that page is labelled "p. 10" or "f. 6r".
- Leading zeros are fine: `?pageID=05` is page 5.

If the viewer is set to show two-page spreads (book view), it opens on the spread that contains page N.

## Other parameter names

`pageid` and `page` also work:

```
/archive/<id>?pageid=5
/archive/<id>?page=5
```

The name is case sensitive: only `pageID`, `pageid` and `page` are recognised.

If a link has more than one of them, the first one present in this list wins: `pageID`, then `pageid`, then `page`. Only that one is read, even if its value is not usable:

| Link | Opens on |
| --- | --- |
| `?page=2&pageID=3` | page 3 (`pageID` wins) |
| `?pageID=abc&page=2` | page 1 (`pageID` wins, and `abc` is not a page number) |

## When the page can't be used

The viewer quietly opens on the first page, with no error message, when:

- the value is not a positive whole number, e.g. `abc`, `1.5`, `-1`, `0` or empty
- the record has fewer pages than requested, e.g. `?pageID=40` on a 12-page record
- the record's manifest can't be loaded to find the page

If a link opens on page 1 unexpectedly, check the parameter name and that the number is within the record's page count.

## Which records it works for

- **Standard IIIF records** shown in the Mirador viewer (records whose manifest URL ends in `manifest.json`).
- **3D/2D records**, where a 3D model is shown alongside the Mirador viewer. The requested page is shown when the 2D view is displayed. Switching between the 3D and 2D views reloads the viewer, which reopens it on the page shown in the address bar, i.e. the page the user was on.

It has no effect on records shown in other viewers (audio, video, PDF, single images, 3D only).

## Copying the address while paging

As the user moves through pages in the viewer (thumbnail strip, arrows or keyboard), the address bar updates to show the page they are on, so copying the URL shares that page:

- Moving to page 4 of `/archive/<id>` changes the address to `/archive/<id>?pageID=4`.
- Moving back to the first page removes the parameter: `/archive/<id>`.
- A `pageid` or `page` parameter is rewritten as `pageID`; other parameters in the address are kept.
- In book view, the address names the page the viewer considers current, normally the first (left) page of the spread.

The address is replaced, not added to the browser history, so paging through a record does not fill the Back button: Back still leaves the record. The page the viewer first opens on is not written back, so a link that couldn't be used (say `?pageID=abc`) stays as it was until the user changes page.

Each page change is recorded in Google Analytics as an `iiif_page_change` event with the page number and the record identifier. It is not counted as a new pageview.
