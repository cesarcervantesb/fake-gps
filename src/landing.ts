import "@fontsource-variable/lexend/index.css";
import "@fontsource-variable/source-sans-3/index.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/landing.css";
import { initHeader, initLanguageSwitch } from "./shared";

interface Shot {
  src: string;
  alt: string;
  trigger: HTMLElement;
}

function initReveal(): void {
  const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  if (items.length === 0) return;

  if (!("IntersectionObserver" in window)) {
    for (const item of items) item.classList.add("is-visible");
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
  );

  for (const item of items) observer.observe(item);
}

function initLightbox(): void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-lightbox]");
  const inner = dialog?.querySelector<HTMLElement>("[data-lightbox-inner]");
  const image = dialog?.querySelector<HTMLImageElement>("[data-lightbox-image]");
  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-shot]"));

  if (!dialog || !inner || !image || triggers.length === 0) return;

  const previous = dialog.querySelector<HTMLButtonElement>("[data-lightbox-prev]");
  const next = dialog.querySelector<HTMLButtonElement>("[data-lightbox-next]");
  const close = dialog.querySelector<HTMLButtonElement>("[data-lightbox-close]");

  const shots: Shot[] = triggers.map((trigger) => {
    const img = trigger.querySelector("img");
    return {
      src: trigger.dataset.full ?? img?.getAttribute("src") ?? "",
      alt: img?.alt ?? "",
      trigger,
    };
  });

  let index = 0;
  let lastTrigger: HTMLElement | null = null;

  const render = (position: number): void => {
    index = (position + shots.length) % shots.length;
    const shot = shots[index];
    image.src = shot.src;
    image.alt = shot.alt;
  };

  const open = (position: number, trigger: HTMLElement): void => {
    lastTrigger = trigger;
    render(position);
    dialog.showModal();
    document.body.classList.add("is-locked");
  };

  triggers.forEach((trigger, position) => {
    trigger.addEventListener("click", () => open(position, trigger));
  });

  previous?.addEventListener("click", () => render(index - 1));
  next?.addEventListener("click", () => render(index + 1));
  close?.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target === inner) dialog.close();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      render(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      render(index - 1);
    }
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("is-locked");
    lastTrigger?.focus();
  });
}

initHeader();
initLanguageSwitch();
initReveal();
initLightbox();
