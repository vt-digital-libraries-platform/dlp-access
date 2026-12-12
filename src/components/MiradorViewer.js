import { Component } from "react";
import Mirador from "mirador";
import ReactGA from "react-ga4";
import {
  canvasIdForPage,
  pageForCanvasId,
  parseRequestedPage,
  searchWithPage
} from "../lib/iiifPageLinks";
import "../css/Viewer.scss";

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
    if (
      this.props.site.miradorOptions &&
      this.props.site.miradorOptions.windowObjects
    ) {
      config.windows[0] = Object.assign(
        config.windows[0],
        this.props.site.miradorOptions.windowObjects
      );
    }
    // A page requested in the URL wins over a site-configured canvasId.
    if (canvasId) {
      config.windows[0] = { ...config.windows[0], canvasId };
    }
    return config;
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

  // Open Mirador on the page requested by ?pageID=N (aliases pageid, page).
  // Only a page >= 2 needs the manifest, fetched first so page 1 never
  // flashes; any failure falls back to opening on page 1. Each call starts a
  // new init generation, so a fetch from an earlier init or before an
  // unmount is discarded when it resolves.
  async initWithRequestedPage() {
    this.initGeneration += 1;
    const generation = this.initGeneration;
    const page = parseRequestedPage(window.location.search);
    let canvasId = null;
    if (page >= 2) {
      canvasId = await this.fetchCanvasIdForPage(page);
      // A newer init or an unmount happened while fetching: drop the result.
      if (generation !== this.initGeneration) return;
    }
    this.followPage(Mirador.viewer(this.miradorConfig(canvasId)));
  }

  // Keep ?pageID in the address bar in step with the page the user moves to
  // in the viewer. replaceState, so paging adds no history entries, and the
  // React Router location is left alone. The page Mirador opens on is not
  // written back; only later changes are.
  followPage(viewer) {
    this.stopFollowingPage();
    const { store } = viewer;
    let lastCanvasId = null;
    this.stopFollowingPage = store.subscribe(() => {
      const state = store.getState();
      const win = Object.values(state.windows)[0];
      const canvasId = win?.canvasId;
      if (!canvasId || canvasId === lastCanvasId) return;
      const isFirstCanvas = lastCanvasId === null;
      lastCanvasId = canvasId;
      if (isFirstCanvas) return;
      const page = pageForCanvasId(
        state.manifests[win.manifestId]?.json,
        canvasId
      );
      if (page) this.showPageInUrl(page);
    });
  }

  stopFollowingPage() {}

  showPageInUrl(page) {
    const { pathname, search, hash } = window.location;
    window.history.replaceState(
      window.history.state,
      "",
      pathname + searchWithPage(search, page) + hash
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
