// Page deep links for IIIF records: /archive/<id>?page=N.

const PAGE_PARAM = "page";

// The 1-based page requested by a URL query string; 1 when absent or invalid.
export function parseRequestedPage(search) {
  const raw = new URLSearchParams(search).get(PAGE_PARAM);
  if (raw === null || !/^\d+$/.test(raw)) return 1;
  const page = Number(raw);
  return page >= 1 ? page : 1;
}

// A query string for a URL showing the given 1-based page: the page
// parameter is set, or removed for page 1. Other parameters are kept.
// Returns "" when no parameters remain.
export function searchWithPage(search, page) {
  const params = new URLSearchParams(search);
  params.delete(PAGE_PARAM);
  if (page >= 2) params.set(PAGE_PARAM, String(page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

// The IDs of a manifest's canvases in default order (IIIF v3 `items`, IIIF v2
// `sequences[0].canvases`); empty if it has none.
function canvasIds(manifest) {
  if (Array.isArray(manifest?.items)) {
    return manifest.items.map((canvas) => canvas?.id);
  }
  const canvases = manifest?.sequences?.[0]?.canvases ?? [];
  return canvases.map((canvas) => canvas?.["@id"]);
}

// The ID of the Nth (1-based) canvas in a manifest's default order, or null
// if there is none.
export function canvasIdForPage(manifest, page) {
  return canvasIds(manifest)[page - 1] ?? null;
}

// The 1-based page of a canvas in a manifest's default order, or null if the
// manifest has no such canvas.
export function pageForCanvasId(manifest, canvasId) {
  const index = canvasIds(manifest).indexOf(canvasId);
  return index === -1 ? null : index + 1;
}
