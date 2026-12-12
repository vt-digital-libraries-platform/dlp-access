// URLs for an archive page's JSON-LD schema, built from origin + path so a
// query string (e.g. ?pageID=3) never leaks into or corrupts them.
export function buildArchiveSchemaUrls(location, collectionCustomKey) {
  const collectionNoid = collectionCustomKey.replace("ark:/53696/", "");
  return {
    url: `${location.origin}${location.pathname}`,
    collectionURL: `${location.origin}/collection/${collectionNoid}`
  };
}
