import {
  canvasIdForPage,
  pageForCanvasId,
  parseRequestedPage,
  searchWithPage
} from "./iiifPageLinks";

describe("parseRequestedPage", () => {
  it("reads a 1-based page number from pageID", () => {
    expect(parseRequestedPage("?pageID=5")).toBe(5);
  });

  it("defaults to page 1 when no page parameter is present", () => {
    expect(parseRequestedPage("")).toBe(1);
    expect(parseRequestedPage("?foo=bar")).toBe(1);
  });

  it.each(["abc", "0", "-1", "1.5", "", "2abc", " "])(
    "falls back to page 1 for invalid value %p",
    (value) => {
      expect(parseRequestedPage(`?pageID=${value}`)).toBe(1);
    }
  );

  it("accepts pageid and page as aliases", () => {
    expect(parseRequestedPage("?pageid=2")).toBe(2);
    expect(parseRequestedPage("?page=2")).toBe(2);
  });

  it("prefers pageID over pageid over page", () => {
    expect(parseRequestedPage("?page=2&pageID=3")).toBe(3);
    expect(parseRequestedPage("?page=2&pageid=4")).toBe(4);
    expect(parseRequestedPage("?page=2&pageid=4&pageID=3")).toBe(3);
  });

  it("does not fall through to a lower alias when the winning one is invalid", () => {
    expect(parseRequestedPage("?pageID=abc&page=2")).toBe(1);
    expect(parseRequestedPage("?pageid=0&page=2")).toBe(1);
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
  it("writes pageID for a page of 2 or more", () => {
    expect(searchWithPage("", 4)).toBe("?pageID=4");
    expect(searchWithPage("?pageID=2", 7)).toBe("?pageID=7");
  });

  it("removes the page parameter for page 1", () => {
    expect(searchWithPage("?pageID=3", 1)).toBe("");
  });

  it("replaces the pageid and page aliases with pageID", () => {
    expect(searchWithPage("?pageid=2", 3)).toBe("?pageID=3");
    expect(searchWithPage("?page=2&pageid=5&pageID=4", 6)).toBe("?pageID=6");
    expect(searchWithPage("?page=2", 1)).toBe("");
  });

  it("keeps other query parameters", () => {
    expect(searchWithPage("?foo=bar&pageID=2&q=a+b", 5)).toBe(
      "?foo=bar&q=a+b&pageID=5"
    );
    expect(searchWithPage("?foo=bar&page=2", 1)).toBe("?foo=bar");
  });
});
