const menuButton = document.querySelector(".menu-toggle");
const navigation = menuButton
  ? document.getElementById(menuButton.getAttribute("aria-controls") || "")
  : null;

if (menuButton && navigation) {
  const header = menuButton.closest(".site-header, .global-site-bar");
  const isEnglish = document.documentElement.lang === "en";
  const labels = isEnglish
    ? { open: "Open menu", close: "Close menu" }
    : { open: "Ouvrir le menu", close: "Fermer le menu" };
  const mobileViewport = window.matchMedia("(max-width: 1060px)");

  function setMenuOpen(open, restoreFocus = false) {
    navigation.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? labels.close : labels.open);
    if (restoreFocus) menuButton.focus();
  }

  menuButton.addEventListener("click", () => {
    setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
  });

  navigation.addEventListener("click", (event) => {
    if (mobileViewport.matches && event.target.closest("a")) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false, true);
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (
      mobileViewport.matches
      && menuButton.getAttribute("aria-expanded") === "true"
      && header
      && !header.contains(event.target)
    ) {
      setMenuOpen(false);
    }
  });

  mobileViewport.addEventListener("change", (event) => {
    if (!event.matches) setMenuOpen(false);
  });
}

// Premium top bar: "More" dropdown closes on outside click, Escape or a choice.
for (const more of document.querySelectorAll("[data-topbar] .tb-more")) {
  document.addEventListener("pointerdown", (event) => {
    if (more.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") more.open = false;
  });
  more.addEventListener("click", (event) => {
    if (event.target.closest("a")) more.open = false;
  });
}

// Premium top bar: highlight the section in view when the link points to this page.
const spyLinks = [...document.querySelectorAll("[data-topbar] .tb-links a[href*='#']")].filter((link) => {
  const url = new URL(link.href, window.location.href);
  return url.pathname === window.location.pathname && url.hash.length > 1;
});
if (spyLinks.length && "IntersectionObserver" in window && !document.querySelector("[data-topbar] .tb-links a[aria-current='page']")) {
  const targets = new Map();
  for (const link of spyLinks) {
    const target = document.getElementById(decodeURIComponent(new URL(link.href, window.location.href).hash.slice(1)));
    if (target) targets.set(target, link);
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const active = targets.get(entry.target);
      for (const link of spyLinks) link.classList.toggle("is-active", link === active);
      for (const more of document.querySelectorAll("[data-topbar] .tb-more")) {
        more.classList.toggle("has-active", Boolean(active && more.contains(active)));
      }
    }
  }, { rootMargin: "-40% 0px -55% 0px" });
  for (const target of targets.keys()) observer.observe(target);
}
