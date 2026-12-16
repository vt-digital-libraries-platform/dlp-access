// An archive page's URL without its query string or hash, e.g. without the
// ?page=3 that the IIIF viewer writes as the user pages through a record.
export function archivePageUrl(location) {
  return `${location.origin}${location.pathname}`;
}

// URLs for an archive page's JSON-LD schema, built from origin + path so a
// query string (e.g. ?page=3) never leaks into or corrupts them.
export function buildArchiveSchemaUrls(location, collectionCustomKey) {
  const collectionNoid = collectionCustomKey.replace("ark:/53696/", "");
  return {
    url: archivePageUrl(location),
    collectionURL: `${location.origin}/collection/${collectionNoid}`
  };
}
