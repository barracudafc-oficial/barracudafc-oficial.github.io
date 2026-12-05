(() => {
  const languages = {es:"Español", en:"English", pt:"Português", fr:"Français", de:"Deutsch", it:"Italiano", "zh-CN":"简体中文", ja:"日本語", ru:"Русский"};
  // New languages are enabled per page only after its complete content and controls are reviewed.
  const originalLanguages = ["es","en","pt","fr","de","it"];
  const reviewedLanguages = (document.documentElement.dataset.bfcReadyLanguages || "").split(/\s+/);
  const enabledLanguages = Object.keys(languages).filter(code => originalLanguages.includes(code) || reviewedLanguages.includes(code));
  const isLanguage = code => enabledLanguages.includes(code || "");
  const storageKey = "barracuda-lang";
  const parameter = new URL(location.href).searchParams.get("lang");
  const knownLanguage = code => Object.hasOwn(languages, code || "") ? code : null;
  const validLanguage = code => isLanguage(code) ? code : null;
  const getSaved = () => {
    try { return knownLanguage(localStorage.getItem(storageKey)); }
    catch { return null; }
  };
  const pack = document.getElementById("bfc-i18n-copy");
  const copy = pack ? JSON.parse(pack.textContent) : {};
  const originals = new WeakMap();
  const attributeNames = ["alt", "aria-label", "placeholder", "title"];
  const languageLabels = {es:"Idioma", en:"Language", pt:"Idioma", fr:"Langue", de:"Sprache", it:"Lingua", "zh-CN":"语言", ja:"言語", ru:"Язык"};
  let selector = [...document.querySelectorAll("select")].find(select =>
    originalLanguages.every(code => [...select.options].some(option => option.value === code)));
  const editorialButtons = document.getElementById("langs");
  const hasButtons = Boolean(editorialButtons?.querySelector("#btn-es"));
  let standalone = false;

  // The magazine keeps legacy page renderers but gives readers one language control.
  if (document.documentElement.hasAttribute("data-bfc-unified-selector") && !hasButtons) {
    const previous = selector;
    const previousParent = previous?.parentElement;
    const associated = previous?.id ? [...document.querySelectorAll("label")].filter(label => label.htmlFor === previous.id) : [];
    if (!selector) {
      standalone = true;
      selector = document.createElement("select");
      selector.id = "bfc-language-select";
    }
    const onlyPicker = previousParent && /^(DIV|LABEL|SPAN)$/.test(previousParent.tagName) &&
      [...previousParent.children].every(child => child === previous || associated.includes(child)) &&
      ![...previousParent.childNodes].some(node => node.nodeType === 3 && node.textContent.trim());
    for (const label of associated) label.setAttribute("data-bfc-retired-language-ui", "");
    if (onlyPicker) previousParent.setAttribute("data-bfc-retired-language-ui", "");
    const wrapper = document.createElement("div");
    wrapper.className = "bfc-article-language";
    wrapper.setAttribute("data-bfc-language-control", "");
    const label = document.createElement("label");
    label.className = "bfc-article-language__inner";
    const title = document.createElement("span");
    title.id = "bfc-language-label";
    title.textContent = languageLabels.es;
    selector.classList.add("bfc-article-language__select");
    selector.setAttribute("aria-labelledby", title.id);
    const initialValue = selector.value;
    const existing = new Map([...selector.options].map(option => [option.value, option]));
    selector.replaceChildren(...enabledLanguages.map(code => {
      const option = existing.get(code) || new Option(languages[code], code);
      option.textContent = languages[code];
      option.lang = code;
      return option;
    }));
    if (enabledLanguages.includes(initialValue)) selector.value = initialValue;
    label.append(title, selector);
    wrapper.append(label);
    document.body.prepend(wrapper);
  }

  if (!selector && !hasButtons) {
    standalone = true;
    const wrapper = document.createElement("div");
    wrapper.dataset.bfcLanguageControl = "";
    wrapper.style.cssText = "display:flex;justify-content:flex-end;padding:.55rem 1rem;background:#29152b;color:white;font:1rem Arial,sans-serif";
    const label = document.createElement("label");
    const title = document.createElement("span");
    title.id = "bfc-language-label";
    title.textContent = "Idioma";
    selector = document.createElement("select");
    selector.style.cssText = "font:inherit;margin-inline-start:.55rem;padding:.25rem;color:#29152b;background:white";
    for (const code of enabledLanguages) {
      selector.add(new Option(languages[code], code));
    }
    label.append(title, selector);
    wrapper.append(label);
    document.body.prepend(wrapper);
  }

  const baseline = validLanguage(document.documentElement.lang) || document.documentElement.lang.slice(0, 2);
  const routeLanguage = location.pathname.match(/\/(?:index-)?(es|en|pt|fr|de|it|zh-CN|ja|ru)\.html$/)?.[1];
  // Keep the visitor's preference separate from the language a page can render.
  let preferredLanguage = knownLanguage(routeLanguage) || knownLanguage(parameter) || getSaved() || validLanguage(baseline) || "es";
  let language = validLanguage(preferredLanguage) || validLanguage(baseline) || "es";

  function translate(owner, key, value) {
    let values = originals.get(owner);
    if (!values) {
      values = new Map();
      originals.set(owner, values);
    }
    let entry = values.get(key);
    if (!entry || entry.last !== value) {
      entry = {source: value, last: value};
      values.set(key, entry);
    }
    const normalized = entry.source.trim().replace(/\s+/g, " ");
    const dict = copy[language];
    let translated = entry.source;
    if (dict && Object.hasOwn(dict, normalized)) {
      translated = entry.source.replace(/\S[\s\S]*\S|\S/, () => dict[normalized]);
    }
    entry.last = translated;
    return translated;
  }

  function renderCopy() {
    if (!pack) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.nodeValue.trim() || node.parentElement.closest("script,style,noscript,template,code,svg,[data-bfc-language-control]")) continue;
      const option = node.parentElement.closest("option");
      if (option && !option.hasAttribute("value")) option.value = option.value;
      const value = translate(node, "text", node.nodeValue);
      if (node.nodeValue !== value) node.nodeValue = value;
    }
    for (const element of document.querySelectorAll("[alt],[aria-label],[placeholder],[title]")) {
      if (element.closest("[data-bfc-language-control]")) continue;
      for (const name of attributeNames) {
        const current = element.getAttribute(name);
        if (!current) continue;
        const value = translate(element, name, current);
        if (value !== current) element.setAttribute(name, value);
      }
    }
    const title = translate(document, "title", document.title);
    if (title !== document.title) document.title = title;
    const description = document.querySelector('meta[name="description"]');
    if (description?.content) description.content = translate(description, "content", description.content);
  }

  function select(code, explicitChange) {
    if (explicitChange) {
      if (!isLanguage(code)) return;
      preferredLanguage = code;
      const url = new URL(location.href);
      url.searchParams.set("lang", preferredLanguage);
      history.replaceState(history.state, "", url);
    }
    language = validLanguage(preferredLanguage) || validLanguage(baseline) || "es";
    document.documentElement.lang = language;
    try { localStorage.setItem(storageKey, preferredLanguage); }
    catch { /* Links still carry the preference. */ }
    const label = document.getElementById("bfc-language-label");
    if (label) label.textContent = languageLabels[language];
    renderCopy();
  }

  if (selector) {
    for (const code of enabledLanguages) {
      if (![...selector.options].some(option => option.value === code)) selector.add(new Option(languages[code], code));
    }
    const initialSelection = selector.value;
    selector.value = language;
    if (!standalone && (initialSelection !== language || baseline !== language)) selector.dispatchEvent(new Event("change", {bubbles:true}));
    selector.addEventListener("change", () => {
      const chosen = selector.value;
      queueMicrotask(() => select(chosen, true));
    });
  } else if (hasButtons) {
    editorialButtons.querySelector("#btn-" + language)?.click();
    editorialButtons.addEventListener("click", event => {
      const lang = event.target.closest("button")?.id?.replace(/^btn-/, "");
      if (isLanguage(lang)) queueMicrotask(() => select(lang, true));
    });
  }
  select(language, false);

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    const href = link?.getAttribute("href");
    if (!href || href.startsWith("#") || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !/\/(?:[^/]+\.html)?$/.test(url.pathname) ||
        /\/(?:index-)?(?:es|en|pt|fr|de|it|zh-CN|ja|ru)\.html$/.test(url.pathname)) return;
    url.searchParams.set("lang", preferredLanguage);
    link.href = url.href;
  }, true);
})();
