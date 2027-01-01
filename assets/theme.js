(function () {
  "use strict";
  var key = "wwf.website.appearance.v1", param = "appearance";
  var selected = "system", local = location.protocol === "file:", persist = false;
  function valid(v) { return v === "system" || v === "light" || v === "dark"; }
  function fromURL() { try { return new URL(location.href).searchParams.get(param); } catch (_) { return null; } }
  if (!local) {
    try {
      var saved = localStorage.getItem(key);
      if (valid(saved)) selected = saved;
      else if (valid(fromURL())) selected = fromURL();
      localStorage.setItem(key, selected);
      persist = true;
    } catch (_) {}
  }
  if ((!persist || local) && valid(fromURL())) selected = fromURL();
  function apply(v) {
    selected = valid(v) ? v : "system";
    if (selected === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", selected);
  }
  function syncLinks() {
    // file: localStorage is not portable across individual HTML files.
    // Only relative internal HTML navigation carries the setting; never external links.
    document.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (!(a.hasAttribute && a.hasAttribute("data-wwf-page")) && !/^(?:\.\.\/|\.\/)?(?:(?:[a-z]+\/)?index\.html|(?:legal\/)?(?:license|notices)\.html)(?:[?#]|$)/i.test(h)) return;
      var u = new URL(h, location.href);
      var here = new URL(location.href), contactLanguage = here.searchParams.get("contactLanguage");
      if (/^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/i.test(contactLanguage || "") && !u.searchParams.has("contactLanguage") && !a.hasAttribute("data-wwf-language") && !a.hasAttribute("data-wwf-auto")) {
        u.searchParams.set("contactLanguage", contactLanguage);
        if (["auto","manual"].includes(here.searchParams.get("language"))) u.searchParams.set("language", here.searchParams.get("language"));
      }
      if (local || !persist) u.searchParams.set(param, selected);
      else u.searchParams.delete(param);
      a.setAttribute("href", h.split(/[?#]/)[0] + u.search + u.hash);
    });
  }
  function rememberURL() {
    if (!local && persist) return;
    try {
      var u = new URL(location.href);
      u.searchParams.set(param, selected);
      history.replaceState(history.state, "", u.href);
    } catch (_) { /* Link propagation still works when file history is restricted. */ }
  }
  apply(selected);
  var bound = new WeakSet();
  function refresh() {
    var select = document.getElementById("appearance");
    if (!select) return;
    select.disabled = false;
    select.value = selected;
    if (!bound.has(select)) {
      bound.add(select);
      select.addEventListener("change", function () {
        apply(select.value);
        if (!local && persist) {
          try { localStorage.setItem(key, selected); } catch (_) { persist = false; }
        }
        refresh();
      });
    }
    syncLinks(); rememberURL();
  }
  window.wwfThemeBind = refresh;
  document.addEventListener("DOMContentLoaded", refresh);
  window.addEventListener("storage", function (event) {
    if (!local && persist && (event.key === key || event.key === null)) {
      apply(event.newValue); refresh();
    }
  });
  window.addEventListener("pageshow", function () {
    if (!local && persist) {
      try { apply(localStorage.getItem(key)); } catch (_) { persist = false; }
    } else if (valid(fromURL())) apply(fromURL());
    refresh();
  });
})();
