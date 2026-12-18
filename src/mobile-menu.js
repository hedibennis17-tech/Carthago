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
  const mobileViewport = window.matchMedia("(max-width: 640px)");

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
