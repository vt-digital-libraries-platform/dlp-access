import ReactGA from "react-ga4";

// Helpers for the archive (record) page.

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

// A function that logs one GA pageview per archive record it is given.
// Repeat calls for the same record send nothing, and the URL is sent
// without its query string, so the ?page the IIIF viewer writes as the user
// pages through a record never adds or splits the record's pageviews.
export function archivePageviewGATracker() {
  let lastItem = null;
  return (item) => {
    if (!item || item === lastItem) return;
    lastItem = item;
    const url = archivePageUrl(window.location);
    ReactGA.send({
      hitType: "pageview",
      page: url,
      location: url,
      title: item.identifier
    });
  };
}
