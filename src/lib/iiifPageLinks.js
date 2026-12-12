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

// The ID of the Nth (1-based) canvas in a manifest's default order (IIIF v3
// `items`, IIIF v2 `sequences[0].canvases`), or null if there is none.
export function canvasIdForPage(manifest, page) {
  if (Array.isArray(manifest?.items)) {
    return manifest.items[page - 1]?.id ?? null;
  }
  const canvases = manifest?.sequences?.[0]?.canvases;
  return canvases?.[page - 1]?.["@id"] ?? null;
}
