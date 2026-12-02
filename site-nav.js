document.querySelectorAll(".topbar").forEach((topbar) => {
  const menuButton = topbar.querySelector(".menu-toggle");
  const navigation = topbar.querySelector(".nav-links");
  if (!menuButton || !navigation) return;

  const closeMenu = () => {
    navigation.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", window.siteI18n?.t("Open navigation menu") || "Open navigation menu");
  };

  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    const label = isOpen ? "Close navigation menu" : "Open navigation menu";
    menuButton.setAttribute("aria-label", window.siteI18n?.t(label) || label);
  });

  document.addEventListener("pipeworld:languagechange", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    const label = isOpen ? "Close navigation menu" : "Open navigation menu";
    menuButton.setAttribute("aria-label", window.siteI18n?.t(label) || label);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  const currentPath = window.location.pathname;
  navigation.querySelectorAll("a[href]").forEach((link) => {
    const target = new URL(link.href, window.location.href);
    if (target.pathname === currentPath && !target.hash) {
      link.setAttribute("aria-current", "page");
    }
  });
});
