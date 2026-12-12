import {
  canvasIdForPage,
  pageForCanvasId,
  parseRequestedPage,
  searchWithPage
} from "./iiifPageLinks";

describe("parseRequestedPage", () => {
  it("reads a 1-based page number from page", () => {
    expect(parseRequestedPage("?page=5")).toBe(5);
  });

  it("defaults to page 1 when no page parameter is present", () => {
    expect(parseRequestedPage("")).toBe(1);
    expect(parseRequestedPage("?foo=bar")).toBe(1);
  });

  it.each(["abc", "0", "-1", "1.5", "", "2abc", " "])(
    "falls back to page 1 for invalid value %p",
    (value) => {
      expect(parseRequestedPage(`?page=${value}`)).toBe(1);
    }
  );

  it("ignores pageID and pageid", () => {
    expect(parseRequestedPage("?pageID=3")).toBe(1);
    expect(parseRequestedPage("?pageid=3")).toBe(1);
    expect(parseRequestedPage("?pageID=3&page=2")).toBe(2);
  });

  it("is case sensitive", () => {
    expect(parseRequestedPage("?Page=2")).toBe(1);
    expect(parseRequestedPage("?PAGE=2")).toBe(1);
  });
});

const v2Manifest = {
  "@context": "http://iiif.io/api/presentation/2/context.json",
  "@id": "https://example.org/iiif/book/manifest.json",
  "@type": "sc:Manifest",
  sequences: [
    {
      "@type": "sc:Sequence",
      canvases: [
        {
          "@id": "https://example.org/iiif/book/canvas/p1",
          "@type": "sc:Canvas"
        },
        {
          "@id": "https://example.org/iiif/book/canvas/p2",
          "@type": "sc:Canvas"
        },
        {
          "@id": "https://example.org/iiif/book/canvas/p3",
          "@type": "sc:Canvas"
        }
      ]
    }
  ]
};

const v3Manifest = {
  "@context": "http://iiif.io/api/presentation/3/context.json",
  id: "https://example.org/iiif/v3book/manifest.json",
  type: "Manifest",
  items: [
    { id: "https://example.org/iiif/v3book/canvas/1", type: "Canvas" },
    { id: "https://example.org/iiif/v3book/canvas/2", type: "Canvas" }
  ]
};

describe("canvasIdForPage", () => {
  it("finds the Nth canvas of a IIIF v2 manifest's default sequence", () => {
    expect(canvasIdForPage(v2Manifest, 2)).toBe(
      "https://example.org/iiif/book/canvas/p2"
    );
  });

  it("finds the Nth canvas of a IIIF v3 manifest's items", () => {
    expect(canvasIdForPage(v3Manifest, 2)).toBe(
      "https://example.org/iiif/v3book/canvas/2"
    );
  });

  it("returns null for a page beyond the canvas count", () => {
    expect(canvasIdForPage(v2Manifest, 4)).toBeNull();
    expect(canvasIdForPage(v3Manifest, 3)).toBeNull();
  });

  it.each([
    ["null", null],
    ["an empty object", {}],
    ["a v2 manifest with no sequences", { sequences: [] }],
    ["a v2 sequence with no canvases", { sequences: [{}] }],
    ["a canvas with no id", { items: [{}, {}] }]
  ])("returns null for %s", (_label, manifest) => {
    expect(canvasIdForPage(manifest, 2)).toBeNull();
  });
});

describe("pageForCanvasId", () => {
  it("gives the 1-based position of a canvas in a IIIF v2 manifest", () => {
    expect(
      pageForCanvasId(v2Manifest, "https://example.org/iiif/book/canvas/p3")
    ).toBe(3);
  });

  it("gives the 1-based position of a canvas in a IIIF v3 manifest", () => {
    expect(
      pageForCanvasId(v3Manifest, "https://example.org/iiif/v3book/canvas/2")
    ).toBe(2);
  });

  it.each([
    ["an unknown canvas", v2Manifest, "https://example.org/other"],
    ["a null manifest", null, "https://example.org/iiif/book/canvas/p1"],
    ["a manifest with no canvases", { sequences: [{}] }, "x"]
  ])("returns null for %s", (_label, manifest, canvasId) => {
    expect(pageForCanvasId(manifest, canvasId)).toBeNull();
  });
});

describe("searchWithPage", () => {
  it("writes page for a page of 2 or more", () => {
    expect(searchWithPage("", 4)).toBe("?page=4");
    expect(searchWithPage("?page=2", 7)).toBe("?page=7");
  });

  it("removes the page parameter for page 1", () => {
    expect(searchWithPage("?page=3", 1)).toBe("");
  });

  it("leaves pageID and pageid alone, as unrelated parameters", () => {
    expect(searchWithPage("?pageID=2", 3)).toBe("?pageID=2&page=3");
    expect(searchWithPage("?pageid=2", 1)).toBe("?pageid=2");
  });

  it("keeps other query parameters", () => {
    expect(searchWithPage("?foo=bar&page=2&q=a+b", 5)).toBe(
      "?foo=bar&q=a+b&page=5"
    );
    expect(searchWithPage("?foo=bar&page=2", 1)).toBe("?foo=bar");
  });
});
