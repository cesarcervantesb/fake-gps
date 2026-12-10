const STORAGE_KEY = "fakegps-lang";

export function initHeader(): void {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;

  const sync = (): void => {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  };

  sync();
  window.addEventListener("scroll", sync, { passive: true });
}

export function initLanguageSwitch(): void {
  const links = document.querySelectorAll<HTMLAnchorElement>("[data-lang-switch] a");

  for (const link of links) {
    link.addEventListener("click", () => {
      const language = link.getAttribute("lang");
      if (language !== "es" && language !== "en") return;

      try {
        window.localStorage.setItem(STORAGE_KEY, language);
      } catch {
        // almacenamiento no disponible: la navegación sigue funcionando
      }
    });
  }
}
