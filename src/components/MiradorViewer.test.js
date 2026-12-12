import { render, waitFor } from "@testing-library/react";
import Mirador from "mirador";
import MiradorViewer from "./MiradorViewer";

jest.mock("mirador", () => ({ viewer: jest.fn() }));

const manifest = (prefix) => ({
  sequences: [
    {
      canvases: [{ "@id": `${prefix}/c1` }, { "@id": `${prefix}/c2` }]
    }
  ]
});

const site = {};
const item = (manifest_url) => ({ manifest_url });

const canvasIdsPassed = () =>
  Mirador.viewer.mock.calls.map(([config]) => config.windows[0].canvasId);

// A fetch whose responses resolve only when the test says so.
function deferredFetch() {
  const pending = {};
  global.fetch = jest.fn(
    (url) =>
      new Promise((resolve) => {
        pending[url] = () =>
          resolve({ ok: true, json: async () => manifest(url) });
      })
  );
  return (url) => pending[url]();
}

describe("MiradorViewer page deep links on re-init", () => {
  beforeEach(() => {
    Mirador.viewer.mockClear();
    window.history.replaceState({}, "", "/archive/abc?pageID=2");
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
    await new Promise((r) => setTimeout(r, 0));
    expect(canvasIdsPassed()).toEqual(["m2/c2"]);
  });

  it("does not initialize Mirador when the fetch resolves after unmount", async () => {
    const respond = deferredFetch();
    const { unmount } = render(
      <MiradorViewer item={item("m1")} site={site} type="3d_2diiif" />
    );
    unmount();
    respond("m1");
    await new Promise((r) => setTimeout(r, 0));
    expect(Mirador.viewer).not.toHaveBeenCalled();
  });
});
