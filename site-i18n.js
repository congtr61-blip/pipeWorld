(() => {
  const catalog = window.siteTranslations;
  if (!catalog || !catalog.zh) {
    throw new Error("The shared Pipe World translation catalog is unavailable.");
  }

  const excludedTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
  const attributeNames = ["alt", "placeholder", "title", "aria-label"];
  const warnedKeys = new Set();
  Object.keys(catalog.zh).forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(catalog.en, key)) catalog.en[key] = key;
  });
  const originalTitle = document.title;
  const metadataSelectors = [
    'meta[name="description"]',
    'meta[property="og:title"]',
    'meta[property="og:description"]',
    'meta[name="twitter:title"]',
    'meta[name="twitter:description"]'
  ];
  const originalMetadata = metadataSelectors
    .map((selector) => document.querySelector(selector))
    .filter(Boolean)
    .map((element) => ({ element, content: element.content }));
  [originalTitle, ...originalMetadata.map(({ content }) => content)].forEach((key) => rememberEnglish(key));

  const normalizeKey = (value) => value.trim().replace(/\s+/g, " ");
  const isChinese = () => document.documentElement.lang === "zh-CN";
  const isDevelopment = () =>
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)
    || new URLSearchParams(window.location.search).has("debugI18n");

  function t(key, variables = {}) {
    const language = isChinese() ? "zh" : "en";
    const source = catalog.en[key] || key;
    const translated = language === "zh" ? catalog.zh[key] : source;
    if (language === "zh" && !translated && /[A-Za-z\u4e00-\u9fff]/.test(key) && isDevelopment() && !warnedKeys.has(key)) {
      warnedKeys.add(key);
      console.warn(`[Pipe World i18n] Missing zh translation for "${key}". Showing English fallback.`);
    }

    return String(translated || source).replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match
    );
  }

  function rememberEnglish(key) {
    if (!Object.prototype.hasOwnProperty.call(catalog.en, key)) {
      catalog.en[key] = key;
    }
  }

  function shouldSkipTextNode(node) {
    const parent = node.parentElement;
    const text = normalizeKey(node.nodeValue || "");
    return !parent
      || excludedTags.has(parent.tagName)
      || parent.closest(".language-toggle")
      || parent.closest("[aria-hidden='true'], [data-i18n]")
      || !text
      || (isChinese() && /[\u4e00-\u9fff]/.test(text));
  }

  function annotateText(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node = walker.nextNode();
    while (node) {
      if (!shouldSkipTextNode(node)) textNodes.push(node);
      node = walker.nextNode();
    }

    textNodes.forEach((textNode) => {
      const parent = textNode.parentElement;
      if (!parent || parent.closest("[data-i18n]")) return;
      const key = normalizeKey(textNode.nodeValue || "");
      rememberEnglish(key);

      if (parent.tagName === "OPTION" || parent.childElementCount === 0) {
        parent.dataset.i18n = key;
        return;
      }

      const source = textNode.nodeValue || "";
      const leading = source.match(/^\s*/)[0];
      const trailing = source.match(/\s*$/)[0];
      const translated = document.createElement("span");
      translated.dataset.i18n = key;
      translated.textContent = key;
      const fragment = document.createDocumentFragment();
      if (leading) fragment.append(document.createTextNode(leading));
      fragment.append(translated);
      if (trailing) fragment.append(document.createTextNode(trailing));
      textNode.replaceWith(fragment);
    });

    const elements = root instanceof Element ? [root, ...root.querySelectorAll("*")] : [...root.querySelectorAll("*")];
    elements.forEach((element) => {
      attributeNames.forEach((name) => {
        const value = element.getAttribute(name);
        if (!value || element.hasAttribute(`data-i18n-${name}`)) return;
        const key = normalizeKey(value);
        if (isChinese() && /[\u4e00-\u9fff]/.test(key)) return;
        rememberEnglish(key);
        element.setAttribute(`data-i18n-${name}`, key);
      });
    });
  }

  function translateAttributes(root = document) {
    const selector = "[data-i18n-alt], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria-label]";
    const elements = root instanceof Element
      ? [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)]
      : [...root.querySelectorAll(selector)];
    elements.forEach((element) => {
      attributeNames.forEach((name) => {
        const key = element.getAttribute(`data-i18n-${name}`);
        const translated = key ? t(key) : "";
        if (key && element.getAttribute(name) !== translated) element.setAttribute(name, translated);
      });
    });
  }

  function updateLanguageButton() {
    document.querySelectorAll(".language-toggle").forEach((button) => {
      const label = t(isChinese() ? "EN" : "中文");
      if (button.textContent !== label) button.textContent = label;
      button.lang = isChinese() ? "en" : "zh";
      button.setAttribute("aria-label", t(isChinese() ? "Switch to English" : "Switch to Chinese"));
      button.setAttribute("aria-pressed", String(isChinese()));
    });
  }

  function updateMenuLabels() {
    document.querySelectorAll(".menu-toggle").forEach((button) => {
      const isOpen = button.getAttribute("aria-expanded") === "true";
      const key = isOpen ? "Close navigation menu" : "Open navigation menu";
      button.setAttribute("aria-label", t(key));
    });
  }

  function translateDocument() {
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.dataset.i18n;
      const translated = key ? t(key) : "";
      if (key && element.textContent !== translated) element.textContent = translated;
    });
    translateAttributes();
    document.title = t(originalTitle);
    originalMetadata.forEach(({ element, content }) => {
      element.content = t(content);
    });
    updateLanguageButton();
    updateMenuLabels();
  }

  function setLanguage(language) {
    const nextLanguage = language === "zh" ? "zh" : "en";
    document.documentElement.lang = nextLanguage === "zh" ? "zh-CN" : "en";
    try {
      window.localStorage.setItem("pipeWorldLanguage", nextLanguage);
    } catch (error) {
      console.warn("[Pipe World i18n] Could not save the language preference.", error);
    }

    document.querySelectorAll(".nav-links.is-open").forEach((navigation) => {
      navigation.classList.remove("is-open");
      const menuButton = navigation.closest(".topbar, header")?.querySelector(".menu-toggle");
      if (menuButton) menuButton.setAttribute("aria-expanded", "false");
    });
    document.body.classList.remove("menu-open");
    translateDocument();
    document.dispatchEvent(new CustomEvent("pipeworld:languagechange", {
      detail: { language: nextLanguage }
    }));
  }

  function initialLanguage() {
    try {
      const saved = window.localStorage.getItem("pipeWorldLanguage");
      if (saved === "en" || saved === "zh") return saved;
      const browserLanguages = navigator.languages || [navigator.language];
      return browserLanguages.some((language) => /^zh(?:-|$)/i.test(language)) ? "zh" : "en";
    } catch (error) {
      console.warn("[Pipe World i18n] Could not read the saved language preference.", error);
      return /^zh(?:-|$)/i.test(navigator.language || "") ? "zh" : "en";
    }
  }

  function validationMessage(field) {
    if (field.validity.valueMissing) return t("Please complete this field.");
    if (field.validity.typeMismatch && field.type === "email") return t("Enter a valid email address.");
    if (field.validity.patternMismatch && field.type === "tel") {
      return t(field.dataset.i18nTitle || field.title || "Enter a valid phone number.");
    }
    return "";
  }

  document.addEventListener("invalid", (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
    field.setCustomValidity(validationMessage(field));
  }, true);

  document.addEventListener("input", (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      event.target.setCustomValidity("");
    }
  });
  document.addEventListener("change", (event) => {
    if (event.target instanceof HTMLSelectElement) event.target.setCustomValidity("");
  });

  window.siteI18n = { t, setLanguage };
  window.t = t;
  document.querySelectorAll(".language-toggle").forEach((button) => {
    button.addEventListener("click", () => setLanguage(isChinese() ? "en" : "zh"));
  });

  annotateText(document.body);
  setLanguage(initialLanguage());

  const observer = new MutationObserver((records) => {
    let hasAddedContent = false;
    records.forEach((record) => {
      if (record.type === "childList" && record.target instanceof Element) {
        if (record.target.dataset.i18n) {
          const key = record.target.dataset.i18n;
          const currentText = normalizeKey(record.target.textContent || "");
          if (currentText && currentText !== t(key)) {
            record.target.dataset.i18n = currentText;
            rememberEnglish(currentText);
          }
        }
        annotateText(record.target);
        hasAddedContent = true;
      }
      record.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          annotateText(node);
        }
      });
      if (record.type === "attributes" && attributeNames.includes(record.attributeName)) {
        const element = record.target;
        if (element.matches(".language-toggle, .menu-toggle")) return;
        const keyAttribute = `data-i18n-${record.attributeName}`;
        const currentValue = normalizeKey(element.getAttribute(record.attributeName) || "");
        const currentKey = element.getAttribute(keyAttribute);
        if (!currentKey || currentValue !== t(currentKey)) {
          const key = currentValue;
          if (key) {
            rememberEnglish(key);
            element.setAttribute(keyAttribute, key);
          }
        }
        translateAttributes(element.parentElement || document);
      }
    });
    if (hasAddedContent) translateDocument();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: attributeNames
  });
})();
