// Page deep links for IIIF records: /archive/<id>?pageID=N (aliases pageid, page).

// Highest precedence first. The first one present decides, even if invalid.
const PAGE_PARAMS = ["pageID", "pageid", "page"];

// The 1-based page requested by a URL query string; 1 when absent or invalid.
export function parseRequestedPage(search) {
  const params = new URLSearchParams(search);
  const name = PAGE_PARAMS.find((p) => params.has(p));
  if (!name) return 1;
  const raw = params.get(name);
  if (!/^\d+$/.test(raw)) return 1;
  const page = Number(raw);
  return page >= 1 ? page : 1;
}

// A query string for a URL showing the given 1-based page: any page
// parameter (including the aliases) is replaced by pageID, or removed for page
// 1. Other parameters are kept. Returns "" when no parameters remain.
export function searchWithPage(search, page) {
  const params = new URLSearchParams(search);
  PAGE_PARAMS.forEach((name) => params.delete(name));
  if (page >= 2) params.set("pageID", String(page));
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
