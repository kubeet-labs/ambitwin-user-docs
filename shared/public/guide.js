// Behaviour of the user guide. Quarkdown's own names appear only here and in guide.css.
(function () {
  var html = document.documentElement;
  var THEME = "ambitwin-guide-theme";
  var root = document.querySelector('meta[name="quarkdown:root-path"]').content;
  var TEXT = {
    it: {
      guide: "Guida", theme: "Tema chiaro o scuro", zoom: "Immagine ingrandita",
      search: "Cerca nella guida", example: "Cerca: soglia, sensori, colori…",
      other: "en", switchTo: "Read this page in English",
    },
    en: {
      guide: "Guide", theme: "Light or dark theme", zoom: "Enlarged picture",
      search: "Search the guide", example: "Search: threshold, sensors, colours…",
      other: "it", switchTo: "Leggi questa pagina in italiano",
    },
  }[html.lang.slice(0, 2) === "it" ? "it" : "en"];
  // storage can be blocked by the browser; the guide then follows the system theme.
  function stored(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (error) {}
    return null;
  }
  html.dataset.theme =
    stored(THEME) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  function button(className, label, icon) {
    var element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.title = label;
    element.setAttribute("aria-label", label);
    element.innerHTML = '<i class="bi bi-' + icon + '" aria-hidden="true"></i>';
    return element;
  }

  function buildHeader(brand) {
    // linking main.qd would compile the home twice, so the address is set here.
    brand.href = root + "/index.html";
    brand.className = "g-brand";
    brand.innerHTML =
      '<span class="g-brand-mark"><i class="bi bi-buildings" aria-hidden="true"></i></span>' +
      '<span class="g-brand-name">Ambitwin</span> <small>' + TEXT.guide + '</small>';
    brand.setAttribute("aria-label", "Ambitwin " + TEXT.guide);

    var menu = button("g-menu", "Menu", "list");
    menu.setAttribute("aria-expanded", "false");
    menu.addEventListener("click", function () {
      var open = html.dataset.menu !== "open";
      html.dataset.menu = open ? "open" : "";
      menu.setAttribute("aria-expanded", String(open));
    });
    document.querySelector("body > header > aside:first-child").prepend(menu);

    var tools = document.createElement("div");
    tools.className = "g-tools";
    var theme = button("", TEXT.theme, "moon");
    theme.addEventListener("click", function () {
      html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
      stored(THEME, html.dataset.theme);
    });
    // Both languages use the same file names, so only the language folder changes.
    var home = new URL(root + "/", location.href).pathname;
    var language = document.createElement("a");
    language.className = "g-language";
    language.href = root + "/../" + TEXT.other + "/" + location.pathname.slice(home.length);
    language.lang = language.hreflang = TEXT.other;
    language.title = TEXT.switchTo;
    language.setAttribute("aria-label", TEXT.switchTo);
    language.innerHTML = '<i class="bi bi-globe" aria-hidden="true"></i> ' + TEXT.other.toUpperCase();
    tools.append(language, theme);
    document.querySelector("body > header > aside:last-child").append(tools);
  }

  function setUpSearch() {
    var input = document.getElementById("search-input");
    input.placeholder = TEXT.example;
    input.setAttribute("aria-label", TEXT.search);
    input.parentNode.querySelector("kbd").textContent = "Ctrl K";
    document.addEventListener("keydown", function (event) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      input.focus();
    });
  }

  function addBreadcrumb() {
    var current = document.querySelector('nav[data-role="page-list"] a[aria-current]');
    var title = document.querySelector(".content-wrapper > main > h1");
    if (!current || !title) return;
    var crumb = document.createElement("p");
    crumb.className = "g-crumb";
    crumb.textContent =
      current.closest("ul").previousElementSibling.textContent.trim() + " / " + current.textContent;
    title.before(crumb);
  }

  function setUpZoom() {
    var dialog = document.createElement("dialog");
    dialog.className = "g-zoom";
    dialog.setAttribute("aria-label", TEXT.zoom);
    var large = document.createElement("img");
    dialog.append(large);
    dialog.addEventListener("click", function () { dialog.close(); });
    document.body.append(dialog);
    document.querySelectorAll(".content-wrapper > main figure img").forEach(function (image) {
      function open() {
        large.src = image.src;
        large.alt = image.alt;
        dialog.showModal();
      }
      image.tabIndex = 0;
      image.addEventListener("click", open);
      image.addEventListener("keydown", function (event) {
        if (event.key === "Enter") open();
      });
    });
  }

  function followScroll() {
    var links = document.querySelectorAll('nav[data-role="table-of-contents"] a');
    var active = 0;
    links.forEach(function (link, index) {
      var target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (target && target.getBoundingClientRect().top <= 120) active = index;
    });
    links.forEach(function (link, index) {
      link.toggleAttribute("data-active", index === active);
    });
  }

  // Quarkdown moves the menu and the brand into place after the page is parsed.
  function whenPlaced(done) {
    var find = function () { return document.querySelector("body > header > aside:first-child a"); };
    if (find()) return done(find());
    var watcher = new MutationObserver(function () {
      if (!find()) return;
      watcher.disconnect();
      done(find());
    });
    watcher.observe(html, { childList: true, subtree: true });
  }

  document.addEventListener("DOMContentLoaded", function () {
    setUpSearch();
    setUpZoom();
    addEventListener("scroll", followScroll, { passive: true });
    whenPlaced(function (brand) {
      buildHeader(brand);
      addBreadcrumb();
      followScroll();
    });
  });
})();
