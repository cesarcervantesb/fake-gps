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

function initCarousel(): void {
  const root = document.querySelector<HTMLElement>("[data-carousel]");
  const track = root?.querySelector<HTMLElement>("[data-carousel-track]");
  const dotsHost = root?.querySelector<HTMLElement>("[data-carousel-dots]");
  const prev = root?.querySelector<HTMLButtonElement>("[data-carousel-prev]");
  const next = root?.querySelector<HTMLButtonElement>("[data-carousel-next]");
  const status = root?.querySelector<HTMLElement>("[data-carousel-status]");
  const slides = Array.from(root?.querySelectorAll<HTMLElement>("[data-slide]") ?? []);

  if (!root || !track || !dotsHost || !prev || !next || slides.length === 0) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const goToLabel = root.dataset.labelGo ?? "Go to screenshot";
  const statusTemplate = root.dataset.labelStatus ?? "{current} / {total}";

  let current = 0;
  let frame = 0;

  const step = (): number => {
    const style = window.getComputedStyle(track);
    const gap = Number.parseFloat(style.columnGap) || Number.parseFloat(style.gap) || 0;
    return slides[0].getBoundingClientRect().width + gap;
  };

  const goTo = (position: number): void => {
    const target = Math.max(0, Math.min(position, slides.length - 1));
    track.scrollTo({
      left: target * step(),
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  };

  const dots = slides.map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "carousel-dot";
    dot.setAttribute("aria-label", `${goToLabel} ${index + 1}`);
    dot.addEventListener("click", () => goTo(index));
    dotsHost.append(dot);
    return dot;
  });

  const sync = (): void => {
    const size = step();
    const position = size > 0 ? Math.round(track.scrollLeft / size) : 0;
    current = Math.max(0, Math.min(position, slides.length - 1));

    slides.forEach((slide, index) => {
      slide.classList.toggle("is-current", index === current);
    });

    dots.forEach((dot, index) => {
      const active = index === current;
      dot.classList.toggle("is-current", active);
      dot.setAttribute("aria-current", active ? "true" : "false");
    });

    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;

    if (status) {
      status.textContent = statusTemplate
        .replace("{current}", String(current + 1))
        .replace("{total}", String(slides.length));
    }
  };

  const requestSync = (): void => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      sync();
    });
  };

  track.addEventListener("scroll", requestSync, { passive: true });
  window.addEventListener("resize", requestSync);

  prev.addEventListener("click", () => goTo(current - 1));
  next.addEventListener("click", () => goTo(current + 1));

  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(current + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(current - 1);
    }
  });

  sync();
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
initCarousel();
initLightbox();
