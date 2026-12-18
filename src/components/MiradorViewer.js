import { Component } from "react";
import Mirador from "mirador";
import ReactGA from "react-ga4";
import {
  canvasIdForPage,
  openingPage,
  pageForCanvasId,
  parseRequestedPage,
  searchWithPage
} from "../lib/iiifPageLinks";
import "../css/Viewer.scss";

// The canvas shown in Mirador's (only) window, and that window's manifest
// JSON, read from the viewer's redux state.
function currentCanvas(state) {
  const win = Object.values(state.windows)[0];
  return {
    canvasId: win?.canvasId,
    manifest: state.manifests[win?.manifestId]?.json
  };
}

class MiradorViewer extends Component {
  constructor(props) {
    super(props);
    this.state = {
      annotationTooltipVisible: false,
      viewTypeControlVisible: false
    };
  }

  miradorConfig(canvasId = null) {
    let config = {
      language: "en",
      id: "mirador_viewer",
      window: {
        allowClose: false,
        allowFullscreen: true,
        allowMaximize: false,
        allowWindowSideBar: false,
        defaultView: "single",
        panels: {
          canvas: false,
          search: false
        }
      },
      views: [{ key: "single", behaviors: ["individuals"] }],
      windows: [
        {
          manifestId: this.props.item.manifest_url
        }
      ],
      thumbnailNavigation: {
        defaultPosition: "far-bottom"
      },
      workspace: {
        draggingEnabled: false,
        allowNewWindows: false,
        isWorkspaceAddVisible: false,
        showZoomControls: true,
        type: "mosaic"
      },
      workspaceControlPanel: {
        enabled: false
      }
    };
    config.windows[0] = Object.assign(
      config.windows[0],
      this.siteWindowConfig()
    );
    // A page requested in the URL wins over a site-configured canvasId.
    if (canvasId) {
      config.windows[0] = { ...config.windows[0], canvasId };
    }
    return config;
  }

  // Window settings from the site config, e.g. a canvasId to open on.
  siteWindowConfig() {
    return this.props.site.miradorOptions?.windowObjects ?? {};
  }

  componentDidUpdate(prevProps) {
    if (
      this.props.item.manifest_url !== prevProps.item.manifest_url ||
      this.props.hidden !== prevProps.hidden
    ) {
      this.initWithRequestedPage();
    }
  }

  componentDidMount() {
    this.initGeneration = 0;
    this.initWithRequestedPage();
  }

  componentWillUnmount() {
    this.initGeneration += 1;
    this.stopFollowingPage();
  }

  stopFollowingPage() {
    this.unsubscribeFromViewer?.();
    this.unsubscribeFromViewer = null;
  }

  // Open Mirador on the page requested by ?page=N.
  // Without a valid ?page Mirador opens where it would by default. With one,
  // even ?page=1 (the manifest may name another start canvas), the manifest
  // is fetched first so the default page never flashes; any failure falls
  // back to the default. Each call starts a new init generation, so a fetch
  // from an earlier init or before an unmount is discarded when it resolves.
  async initWithRequestedPage() {
    this.initGeneration += 1;
    const generation = this.initGeneration;
    // The old viewer must not write the URL while the new one is set up.
    this.stopFollowingPage();
    const page = parseRequestedPage(window.location.search);
    let canvasId = null;
    if (page !== null) {
      canvasId = await this.fetchCanvasIdForPage(page);
      // A newer init or an unmount happened while fetching: drop the result.
      if (generation !== this.initGeneration) return;
    }
    this.followPage(Mirador.viewer(this.miradorConfig(canvasId)));
  }

  // Keep ?page in the address bar in step with the page the user moves to
  // in the viewer. replaceState, so paging adds no history entries, and the
  // React Router location is left alone. The page Mirador opens on is not
  // written back; only later changes are.
  followPage(viewer) {
    const { store } = viewer;
    let lastCanvasId = null;
    this.unsubscribeFromViewer = store.subscribe(() => {
      const { canvasId, manifest } = currentCanvas(store.getState());
      if (!canvasId || canvasId === lastCanvasId) return;
      const isFirstCanvas = lastCanvasId === null;
      lastCanvasId = canvasId;
      if (isFirstCanvas) return;
      const page = pageForCanvasId(manifest, canvasId);
      if (page) this.recordPageChange(page, manifest);
    });
  }

  // Show the page in the address bar and log the change in GA. ?page is
  // left out only for the page Mirador would open on without it, so the URL
  // always reopens the page shown.
  recordPageChange(page, manifest) {
    const { pathname, search, hash } = window.location;
    const defaultPage = openingPage(manifest, this.siteWindowConfig());
    window.history.replaceState(
      window.history.state,
      "",
      pathname + searchWithPage(search, page, defaultPage) + hash
    );
    ReactGA.event("iiif_page_change", {
      page_number: page,
      identifier: this.props.item.identifier
    });
  }

  async fetchCanvasIdForPage(page) {
    try {
      const response = await fetch(this.props.item.manifest_url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const canvasId = canvasIdForPage(await response.json(), page);
      if (!canvasId)
        console.warn(`IIIF page link: no page ${page} in manifest`);
      return canvasId;
    } catch (error) {
      console.warn("IIIF page link: could not load manifest", error);
      return null;
    }
  }

  wrapIf3D2D(miradorElement) {
    const hidden = this.props.hidden ? "hidden" : "";
    if (this.props.type === "3d_2diiif") {
      return (
        <div id="mirador-vis" className={hidden}>
          {miradorElement}
        </div>
      );
    } else {
      return miradorElement;
    }
  }

  render() {
    return this.wrapIf3D2D(<div id={this.miradorConfig().id}></div>);
  }
}

export default MiradorViewer;
