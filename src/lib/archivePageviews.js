import ReactGA from "react-ga4";
import { archivePageUrl } from "./archiveUrls";

// A function that logs one GA pageview per archive record it is given.
// Repeat calls for the same record send nothing, and the URL is sent
// without its query string, so the ?page the IIIF viewer writes as the user
// pages through a record never adds or splits the record's pageviews.
export function archivePageviewTracker() {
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
