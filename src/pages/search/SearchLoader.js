import React, { Component } from "react";
import { withRouter } from "../../lib/WithRouter.js";
import { SiteTitle } from "../../components/SiteTitle";
import { fetchLanguages } from "../../lib/fetchTools";
import { fetchSearchResults } from "../../lib/fetchTools";

import SearchResults from "./SearchResults";
import "../../css/Typography.scss";

let nextTokens = [];

// Paths that act as aliases for a pre-filtered search. When one of these
// paths is visited without the given param in the query string, the default
// value is applied (e.g. /collections behaves like /search?category=collection).
const ALIAS_DEFAULT_PARAMS = {
  "/collections": { category: "collection" }
};

class SearchLoader extends Component {
  constructor(props) {
    super(props);
    this.state = {
      items: null,
      nextTokens: [],
      limit: 10,
      page: 0,
      totalPages: 1,
      filters: {},
      field: "all",
      view: "Gallery",
      q: "",
      languages: null,
      sort: {
        field: "title",
        direction: "asc"
      }
    };
  }

  updateFormState = (name, val) => {
    if (name === "sort") {
      this.setState(
        {
          [name]: val
        },
        function () {
          this.loadItems();
        }
      );
    } else {
      const url = this.setParams(name, val);
      this.props.navigate(`?${url}`);
    }
  };

  setParams = (name, val) => {
    let q = name === "q" ? val : this.state.q;
    let field = name === "field" ? val : this.state.field;
    let view = name === "view" ? val : this.state.view;
    let filters = name === "filters" ? val : this.state.filters;
    const searchParams = new URLSearchParams();
    const searchQuery = {
      q: q,
      field: field,
      view: view,
      ...filters
    };

    for (const key of Object.keys(searchQuery)) {
      if (Array.isArray(searchQuery[key])) {
        searchQuery[key].forEach((val) => {
          searchParams.append(key, val);
        });
      } else {
        searchParams.set(key, searchQuery[key]);
      }
    }
    return searchParams.toString();
  };

  previousPage() {
    this.setState(
      {
        page: this.state.page - 1
      },
      function () {
        this.loadItems();
        this.scrollUp();
      }
    );
  }

  nextPage() {
    this.setState(
      {
        page: this.state.page + 1
      },
      function () {
        this.loadItems();
        this.scrollUp();
      }
    );
  }
  setPage(page) {
    this.setState(
      {
        page: page
      },
      function () {
        this.loadItems();
      }
    );
  }

  scrollUp() {
    if (typeof this.props.scrollUp === "function") {
      this.props.scrollUp(new Event("click"));
    }
  }

  setLimit(event, result) {
    this.setState(
      {
        limit: parseInt(result.value),
        page: 0
      },
      function () {
        this.loadItems();
      }
    );
  }

  getParams(location) {
    const searchParams = new URLSearchParams(location.search);
    const aliasDefaults =
      ALIAS_DEFAULT_PARAMS[location.pathname.replace(/\/+$/, "")] || {};
    for (const [key, val] of Object.entries(aliasDefaults)) {
      if (!searchParams.get(key)) {
        searchParams.set(key, val);
      }
    }
    let restQuery = {};
    const otherKeys = ["field", "q", "view"];
    for (let pair of searchParams.entries()) {
      if ((pair[0] === "category" || pair[0] === "collection") && pair[1]) {
        restQuery[pair[0]] = pair[1];
      } else if (!otherKeys.includes(pair[0]) && pair[1]) {
        if (!restQuery[pair[0]]) {
          restQuery[pair[0]] = [];
        }
        restQuery[pair[0]].push(pair[1]);
      }
    }
    return {
      q: searchParams.get("q") || "",
      field: searchParams.get("field") || "all",
      view: searchParams.get("view") || "Gallery",
      ...restQuery
    };
  }

  async loadItems() {
    const { q, field, view, sort, ...filters } = this.getParams(
      this.props.location
    );
    let searchInput = {};
    if (field && q) {
      searchInput = { [field]: q };
    }
    this.setState({
      q: q,
      field: field,
      view: view,
      filters: filters
    });
    let options = {
      filter: { ...filters, ...searchInput },
      sort: this.state.sort,
      limit: this.state.limit,
      nextToken: this.state.nextTokens[this.state.page]
    };
    let searchResults = await fetchSearchResults(this, options);
    if (searchResults) {
      nextTokens[this.state.page + 1] = searchResults.nextToken;
      this.setState({
        items: searchResults.items,
        total: searchResults.total,
        nextTokens: nextTokens,
        totalPages: Math.ceil(searchResults.total / this.state.limit)
      });
    } else {
      this.setState({
        items: [],
        total: 0,
        nextTokens: [],
        totalPages: 0
      });
    }
  }

  componentDidUpdate(prevProps) {
    if (
      this.props.location.pathname !== prevProps.location.pathname ||
      this.props.location.key !== prevProps.location.key
    ) {
      fetchLanguages(this, this.props.site, "name", this.loadItems);
    }
  }

  componentDidMount() {
    fetchLanguages(this, this.props.site, "name", this.loadItems);
  }

  render() {
    if (this.state.items !== null) {
      let searchPageInfo = JSON.parse(this.props.site.searchPage);

      return (
        <div>
          <SiteTitle
            data={{ title: "Search" }}
            site={this.props.site}
            template="{{title}}"
          />
          <div className="container typography-wrapper">
            <h1>Search</h1>
            <SearchResults
              site={this.props.site}
              items={this.state.items}
              total={this.state.total}
              page={this.state.page}
              limit={this.state.limit}
              setLimit={this.setLimit.bind(this)}
              previousPage={this.previousPage.bind(this)}
              nextPage={this.nextPage.bind(this)}
              setPage={this.setPage.bind(this)}
              totalPages={this.state.totalPages}
              filters={this.state.filters}
              field={this.state.field}
              q={this.state.q}
              view={this.state.view}
              updateFormState={this.updateFormState}
              searchFacets={searchPageInfo.facets}
              searchSorts={searchPageInfo.sort}
            />
          </div>
        </div>
      );
    } else {
      return <div>Loading</div>;
    }
  }
}

export default withRouter(SearchLoader);
