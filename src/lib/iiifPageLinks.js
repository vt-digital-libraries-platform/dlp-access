// Page deep links for IIIF records: /archive/<id>?page=N.

const PAGE_PARAM = "page";

// The 1-based page requested by a URL query string; null when absent or
// invalid, i.e. the viewer should open where it would by default.
export function parseRequestedPage(search) {
  const raw = new URLSearchParams(search).get(PAGE_PARAM);
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const page = Number(raw);
  return page >= 1 ? page : null;
}

// A query string for a URL showing the given 1-based page. The page
// parameter is removed when the page is the one the viewer opens on without
// it (openingPage, see below), and set otherwise. Other parameters are kept.
// Returns "" when no parameters remain.
export function searchWithPage(search, page, openingPage = 1) {
  const params = new URLSearchParams(search);
  params.delete(PAGE_PARAM);
  if (page !== openingPage) params.set(PAGE_PARAM, String(page));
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

// The ID of the canvas a manifest asks viewers to start on (IIIF v2
// `startCanvas` on the default sequence; IIIF v3 `start`, a canvas or a
// specific resource), or null if it names none.
function startCanvasId(manifest) {
  const sequence = manifest?.sequences?.[0];
  if (sequence?.startCanvas) return sequence.startCanvas;
  const start = manifest?.start ?? sequence?.start;
  return start?.id ?? start?.source ?? null;
}

// The 1-based page Mirador 3 opens a manifest on when no page is requested,
// given the window config it is started with: the config's canvasId, else
// the manifest's start canvas, else the config's canvasIndex, else page 1.
// A canvas or index the manifest doesn't have is skipped, as Mirador does.
export function openingPage(manifest, windowConfig = {}) {
  const { canvasId, canvasIndex } = windowConfig;
  return (
    (canvasId && pageForCanvasId(manifest, canvasId)) ||
    pageForCanvasId(manifest, startCanvasId(manifest)) ||
    (Number.isInteger(canvasIndex) &&
      canvasIdForPage(manifest, canvasIndex + 1) &&
      canvasIndex + 1) ||
    1
  );
}
