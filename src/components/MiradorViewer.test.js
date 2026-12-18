import { render, waitFor } from "@testing-library/react";
import Mirador from "mirador";
import ReactGA from "react-ga4";
import MiradorViewer from "./MiradorViewer";

// A stand-in for Mirador.viewer: its store holds one window, like the real
// one, and the test drives it with loadManifest and showCanvas.
function fakeViewer(config) {
  const listeners = new Set();
  let state = {
    windows: {
      w1: {
        manifestId: config.windows[0].manifestId,
        canvasId: config.windows[0].canvasId ?? null
      }
    },
    manifests: {}
  };
  const update = (change) => {
    state = change(state);
    listeners.forEach((listener) => listener());
  };
  const withWindow = (s, changes) => ({
    ...s.windows,
    w1: { ...s.windows.w1, ...changes }
  });
  return {
    store: {
      getState: () => state,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    },
    // The manifest arrives; Mirador shows the canvas it was told to, else
    // the manifest's start canvas, else its first canvas.
    loadManifest: (json) =>
      update((s) => ({
        manifests: { [s.windows.w1.manifestId]: { json } },
        windows: withWindow(s, {
          canvasId:
            s.windows.w1.canvasId ??
            json.sequences[0].startCanvas ??
            canvasIdOf(json, 0)
        })
      })),
    showCanvas: (canvasId) =>
      update((s) => ({ ...s, windows: withWindow(s, { canvasId }) }))
  };
}

const canvasIdOf = (json, index) => json.sequences[0].canvases[index]["@id"];

jest.mock("mirador", () => ({ viewer: jest.fn() }));
jest.mock("react-ga4", () => ({
  __esModule: true,
  default: { event: jest.fn(), send: jest.fn() }
}));

beforeEach(() => {
  Mirador.viewer.mockReset();
  Mirador.viewer.mockImplementation(fakeViewer);
  ReactGA.event.mockClear();
});

const manifest = (url) => ({
  sequences: [
    {
      canvases: [
        { "@id": `${url}/c1` },
        { "@id": `${url}/c2` },
        { "@id": `${url}/c3` }
      ]
    }
  ]
});

const withStart = (json, startCanvas) => ({
  sequences: [{ ...json.sequences[0], startCanvas }]
});

const site = {};
const item = (manifest_url) => ({ manifest_url });

const canvasIdsPassed = () =>
  Mirador.viewer.mock.calls.map(([config]) => config.windows[0].canvasId);

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

// A fetch whose responses resolve only when the test says so. respond(url)
// answers the latest fetch of url; respond(url, 0) answers the first one.
function deferredFetch() {
  const pending = {};
  global.fetch = jest.fn(
    (url) =>
      new Promise((resolve) => {
        (pending[url] ??= []).push(() =>
          resolve({ ok: true, json: async () => manifest(url) })
        );
      })
  );
  return (url, index = -1) => pending[url].at(index)();
}

describe("MiradorViewer page deep links on re-init", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/archive/abc?page=2");
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
    delete global.fetch;
  });

  it("opens the requested page of the new manifest when the record changes", async () => {
    const respond = deferredFetch();
    const { rerender } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" />
    );
    respond("m1");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m1/c2"]));

    rerender(<MiradorViewer item={item("m2")} site={site} type="3d_2diiif" />);
    respond("m2");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m1/c2", "m2/c2"]));
  });

  it("passes page 1's canvas for ?page=1, so a start canvas can't win", async () => {
    window.history.replaceState({}, "", "/archive/abc?page=1");
    const respond = deferredFetch();
    render(<MiradorViewer item={item("m1")} site={site} />);
    expect(Mirador.viewer).not.toHaveBeenCalled();
    respond("m1");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m1/c1"]));
  });

  it("fetches nothing without ?page, leaving Mirador on its default", () => {
    window.history.replaceState({}, "", "/archive/abc");
    global.fetch = jest.fn();
    render(<MiradorViewer item={item("m1")} site={site} />);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(canvasIdsPassed()).toEqual([undefined]);
  });

  it("keeps the requested page when the 3D/2D hidden toggle flips", async () => {
    const respond = deferredFetch();
    const { rerender } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" hidden />
    );
    respond("m1");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m1/c2"]));

    rerender(
      <MiradorViewer
        item={item("m1")}
        site={site}
        type="3d_2diiif"
        hidden={false}
      />
    );
    respond("m1");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m1/c2", "m1/c2"]));
  });

  it("never applies the previous record's canvas when its fetch resolves late", async () => {
    const respond = deferredFetch();
    const { rerender } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" />
    );
    rerender(<MiradorViewer item={item("m2")} site={site} type="3d_2diiif" />);
    respond("m2");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m2/c2"]));

    respond("m1");
    await flushPromises();
    expect(canvasIdsPassed()).toEqual(["m2/c2"]);
  });

  it("ignores a fetch from before a 3D/2D toggle when it resolves late", async () => {
    const respond = deferredFetch();
    const { rerender } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" hidden />
    );
    rerender(
      <MiradorViewer
        item={item("m1")}
        site={site}
        type="3d_2diiif"
        hidden={false}
      />
    );
    respond("m1");
    await waitFor(() => expect(canvasIdsPassed()).toEqual(["m1/c2"]));

    respond("m1", 0);
    await flushPromises();
    expect(Mirador.viewer).toHaveBeenCalledTimes(1);
  });

  it("does not initialize Mirador when the fetch resolves after unmount", async () => {
    const respond = deferredFetch();
    const { unmount } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" />
    );
    unmount();
    respond("m1");
    await flushPromises();
    expect(Mirador.viewer).not.toHaveBeenCalled();
  });
});

describe("MiradorViewer keeps ?page in step with the page shown", () => {
  const viewers = () => Mirador.viewer.mock.results.map((r) => r.value);

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("writes the page the user moves to without adding history entries", () => {
    window.history.replaceState({}, "", "/archive/abc?foo=bar");
    const historyLength = window.history.length;
    render(<MiradorViewer item={item("m1")} site={site} />);
    const [viewer] = viewers();
    viewer.loadManifest(manifest("m1"));

    viewer.showCanvas("m1/c3");
    expect(window.location.search).toBe("?foo=bar&page=3");
    expect(window.location.pathname).toBe("/archive/abc");

    viewer.showCanvas("m1/c1");
    expect(window.location.search).toBe("?foo=bar");
    expect(window.history.length).toBe(historyLength);
  });

  it("ignores pageID and pageid, leaving them in the URL", () => {
    window.history.replaceState({}, "", "/archive/abc?pageID=3");
    render(<MiradorViewer item={item("m1")} site={site} />);
    expect(global.fetch).toBeUndefined();
    expect(canvasIdsPassed()).toEqual([undefined]);
    const [viewer] = viewers();
    viewer.loadManifest(manifest("m1"));
    viewer.showCanvas("m1/c2");
    expect(window.location.search).toBe("?pageID=3&page=2");
  });

  it("sends a GA event for each page change", () => {
    window.history.replaceState({}, "", "/archive/abc");
    render(
      <MiradorViewer
        item={{ manifest_url: "m1", identifier: "abc" }}
        site={site}
      />
    );
    const [viewer] = viewers();
    viewer.loadManifest(manifest("m1"));
    viewer.showCanvas("m1/c2");
    viewer.showCanvas("m1/c2");
    viewer.showCanvas("m1/c1");
    expect(ReactGA.event.mock.calls).toEqual([
      ["iiif_page_change", { page_number: 2, identifier: "abc" }],
      ["iiif_page_change", { page_number: 1, identifier: "abc" }]
    ]);
  });

  it("leaves the URL alone for the page Mirador opens on", () => {
    window.history.replaceState({}, "", "/archive/abc?page=abc");
    render(<MiradorViewer item={item("m1")} site={site} />);
    const [viewer] = viewers();
    viewer.loadManifest(manifest("m1"));
    expect(window.location.search).toBe("?page=abc");
    expect(ReactGA.event).not.toHaveBeenCalled();
  });

  it("stops following a viewer once Mirador re-initializes", () => {
    window.history.replaceState({}, "", "/archive/abc");
    const { rerender } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" hidden />
    );
    const [oldViewer] = viewers();
    oldViewer.loadManifest(manifest("m1"));
    rerender(
      <MiradorViewer
        item={item("m1")}
        site={site}
        type="3d_2diiif"
        hidden={false}
      />
    );
    const [, newViewer] = viewers();
    newViewer.loadManifest(manifest("m1"));

    oldViewer.showCanvas("m1/c3");
    expect(window.location.search).toBe("");

    newViewer.showCanvas("m1/c2");
    expect(window.location.search).toBe("?page=2");
  });

  it("stops following the old viewer while a re-init fetches the manifest", () => {
    window.history.replaceState({}, "", "/archive/abc");
    const respond = deferredFetch();
    const { rerender } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" hidden />
    );
    const [oldViewer] = viewers();
    oldViewer.loadManifest(manifest("m1"));
    oldViewer.showCanvas("m1/c2");
    expect(window.location.search).toBe("?page=2");

    // Page 2 is requested, so this re-init waits on a manifest fetch.
    rerender(
      <MiradorViewer
        item={item("m1")}
        site={site}
        type="3d_2diiif"
        hidden={false}
      />
    );
    oldViewer.showCanvas("m1/c3");
    expect(window.location.search).toBe("?page=2");
    expect(ReactGA.event).toHaveBeenCalledTimes(1);
    respond("m1");
  });

  it("writes ?page=1 when the manifest starts on another page", () => {
    window.history.replaceState({}, "", "/archive/abc");
    render(<MiradorViewer item={item("m1")} site={site} />);
    const [viewer] = viewers();
    viewer.loadManifest(withStart(manifest("m1"), "m1/c3"));
    expect(window.location.search).toBe("");

    viewer.showCanvas("m1/c1");
    expect(window.location.search).toBe("?page=1");

    viewer.showCanvas("m1/c3");
    expect(window.location.search).toBe("");
  });

  it("writes ?page=1 when the site config opens on another canvas", () => {
    window.history.replaceState({}, "", "/archive/abc");
    const siteWithCanvas = {
      miradorOptions: { windowObjects: { canvasId: "m1/c2" } }
    };
    render(<MiradorViewer item={item("m1")} site={siteWithCanvas} />);
    const [viewer] = viewers();
    viewer.loadManifest(manifest("m1"));
    viewer.showCanvas("m1/c1");
    expect(window.location.search).toBe("?page=1");
    viewer.showCanvas("m1/c2");
    expect(window.location.search).toBe("");
  });

  it("stops following the viewer after unmount", () => {
    window.history.replaceState({}, "", "/archive/abc");
    const { unmount } = render(<MiradorViewer item={item("m1")} site={site} />);
    const [viewer] = viewers();
    viewer.loadManifest(manifest("m1"));
    unmount();
    viewer.showCanvas("m1/c2");
    expect(window.location.search).toBe("");
    expect(ReactGA.event).not.toHaveBeenCalled();
  });
});
