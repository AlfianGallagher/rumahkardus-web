/* Public project-page routing, shared by the catalog and the pages. */
(() => {
  "use strict";
  const pages = {
    p3precomp: {title: "Persona 3 Portable", label: "P3PRecomp"},
    assassinscreed: {title: "Assassin's Creed", label: "Assassin's Creed"},
    fifastreet: {title: "FIFA Street", label: "FIFA Street"}
  };
  const compact = value => String(value ?? "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
  const matchers = {
    p3precomp: /persona3portable|p3precomp|^p3p(?:android|aot|port)?$|^persona3p$/,
    assassinscreed: /assassinscreed|assasin(?:s)?creed|assassincreed|^acbloodlines(?:recomp|port|android)?$/,
    fifastreet: /fifastreet|^fs(?:1|2|3)?recomp$/
  };
  function route(row) {
    const values = [row?.name, row?.name_id, row?.name_ja, row?.project_code].map(compact);
    const matches = Object.keys(pages).filter(key => values.some(v => matchers[key].test(v)));
    return matches.length === 1 ? matches[0] : null;
  }
  function candidates(rows, slug) { return rows.filter(row => route(row) === slug); }
  function href(row, rows, root="./") {
    const slug = route(row);
    if (!slug) return null;
    let url = root + slug + "/";
    if (candidates(rows, slug).length > 1 && row.id != null) url += "?project=" + encodeURIComponent(String(row.id));
    return url;
  }
  function resolve(rows, slug, id) {
    const options = candidates(rows, slug);
    if (id != null) return {project: options.find(row => String(row.id) === id) || null, options: []};
    return {project: options.length === 1 ? options[0] : null, options: options.length > 1 ? options : []};
  }
  window.RKProjectRoutes = Object.freeze({pages: Object.freeze(pages), route, candidates, href, resolve});
})();
