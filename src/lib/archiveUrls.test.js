import { buildArchiveSchemaUrls } from "./archiveUrls";

const loc = (pathname, search = "") => ({
  origin: "https://iawa.lib.vt.edu",
  pathname,
  search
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
      loc("/archive/abc12345", "?pageID=3"),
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
