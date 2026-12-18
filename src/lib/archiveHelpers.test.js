import ReactGA from "react-ga4";
import {
  archivePageUrl,
  archivePageviewGATracker,
  buildArchiveSchemaUrls
} from "./archiveHelpers";

jest.mock("react-ga4", () => ({
  __esModule: true,
  default: { send: jest.fn() }
}));

const loc = (pathname, search = "") => ({
  origin: "https://iawa.lib.vt.edu",
  pathname,
  search
});

describe("archivePageUrl", () => {
  it("drops the query string and hash", () => {
    expect(
      archivePageUrl({ ...loc("/archive/abc12345", "?page=3"), hash: "#x" })
    ).toBe("https://iawa.lib.vt.edu/archive/abc12345");
  });
});

describe("buildArchiveSchemaUrls", () => {
  it("builds the collection URL from the origin and the collection noid", () => {
    const { collectionURL } = buildArchiveSchemaUrls(
      loc("/archive/abc12345"),
      "ark:/53696/xyz98765"
    );
    expect(collectionURL).toBe("https://iawa.lib.vt.edu/collection/xyz98765");
  });

  it("produces the same collection URL when a query string is present", () => {
    const plain = buildArchiveSchemaUrls(
      loc("/archive/abc12345"),
      "ark:/53696/xyz98765"
    );
    const withQuery = buildArchiveSchemaUrls(
      loc("/archive/abc12345", "?page=3"),
      "ark:/53696/xyz98765"
    );
    expect(withQuery.collectionURL).toBe(plain.collectionURL);
  });

  it("uses the canonical archive URL, without the query string", () => {
    const { url } = buildArchiveSchemaUrls(
      loc("/archive/abc12345", "?foo=bar"),
      "ark:/53696/xyz98765"
    );
    expect(url).toBe("https://iawa.lib.vt.edu/archive/abc12345");
  });
});

describe("archivePageviewGATracker", () => {
  beforeEach(() => {
    ReactGA.send.mockClear();
    window.history.replaceState({}, "", "/archive/abc?page=3#top");
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("sends the record's URL without ?page", () => {
    archivePageviewGATracker()({ identifier: "Ms1988-001" });
    const url = `${window.location.origin}/archive/abc`;
    expect(ReactGA.send.mock.calls).toEqual([
      [{ hitType: "pageview", page: url, location: url, title: "Ms1988-001" }]
    ]);
  });

  it("sends one pageview per record, however often it is called", () => {
    const track = archivePageviewGATracker();
    const first = { identifier: "Ms1988-001" };
    track(first);
    window.history.replaceState({}, "", "/archive/abc?page=4");
    track(first);
    expect(ReactGA.send).toHaveBeenCalledTimes(1);

    track({ identifier: "Ms1988-002" });
    expect(ReactGA.send).toHaveBeenCalledTimes(2);
  });

  it("sends nothing before a record has loaded", () => {
    archivePageviewGATracker()(null);
    expect(ReactGA.send).not.toHaveBeenCalled();
  });
});
