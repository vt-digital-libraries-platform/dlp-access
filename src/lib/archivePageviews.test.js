import ReactGA from "react-ga4";
import { archivePageviewTracker } from "./archivePageviews";

jest.mock("react-ga4", () => ({
  __esModule: true,
  default: { send: jest.fn() }
}));

describe("archivePageviewTracker", () => {
  beforeEach(() => {
    ReactGA.send.mockClear();
    window.history.replaceState({}, "", "/archive/abc?page=3#top");
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("sends the record's URL without ?page", () => {
    archivePageviewTracker()({ identifier: "Ms1988-001" });
    const url = `${window.location.origin}/archive/abc`;
    expect(ReactGA.send.mock.calls).toEqual([
      [{ hitType: "pageview", page: url, location: url, title: "Ms1988-001" }]
    ]);
  });

  it("sends one pageview per record, however often it is called", () => {
    const track = archivePageviewTracker();
    const first = { identifier: "Ms1988-001" };
    track(first);
    window.history.replaceState({}, "", "/archive/abc?page=4");
    track(first);
    expect(ReactGA.send).toHaveBeenCalledTimes(1);

    track({ identifier: "Ms1988-002" });
    expect(ReactGA.send).toHaveBeenCalledTimes(2);
  });

  it("sends nothing before a record has loaded", () => {
    archivePageviewTracker()(null);
    expect(ReactGA.send).not.toHaveBeenCalled();
  });
});
