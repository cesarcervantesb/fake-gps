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
  const toggle = root?.querySelector<HTMLButtonElement>("[data-carousel-toggle]");
  const status = root?.querySelector<HTMLElement>("[data-carousel-status]");
  const slides = Array.from(root?.querySelectorAll<HTMLElement>("[data-slide]") ?? []);

  if (!root || !track || !dotsHost || !prev || !next || slides.length === 0) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const goToLabel = root.dataset.labelGo ?? "Go to screenshot";
  const statusTemplate = root.dataset.labelStatus ?? "{current} / {total}";
  const playLabel = root.dataset.labelPlay ?? "Play";
  const pauseLabel = root.dataset.labelPause ?? "Pause";
  const interval = Number(root.dataset.interval) || 2000;
  const startIndex = Math.min(1, slides.length - 1);
  const lastIndex = slides.length - 1;

  let current = startIndex;
  let frame = 0;
  let animation = 0;
  let timer = 0;
  let userPaused = reduceMotion.matches;
  let hovering = false;
  let focused = false;
  let inView = false;

  const step = (): number => {
    const style = window.getComputedStyle(track);
    const gap = Number.parseFloat(style.columnGap) || Number.parseFloat(style.gap) || 0;
    return slides[0].getBoundingClientRect().width + gap;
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

  const applyCurrent = (index: number): void => {
    current = Math.max(0, Math.min(index, lastIndex));

    slides.forEach((slide, position) => {
      slide.classList.toggle("is-current", position === current);
    });

    dots.forEach((dot, position) => {
      const active = position === current;
      dot.classList.toggle("is-current", active);
      dot.setAttribute("aria-current", active ? "true" : "false");
    });

    prev.disabled = current === 0;
    next.disabled = current === lastIndex;
  };

  const announce = (position: number): void => {
    if (!status) return;
    status.textContent = statusTemplate
      .replace("{current}", String(position + 1))
      .replace("{total}", String(slides.length));
  };

  const stopAnimation = (): void => {
    if (animation) {
      window.cancelAnimationFrame(animation);
      animation = 0;
    }
    if (track.style.scrollSnapType) track.style.scrollSnapType = "";
  };

  const scrollToPosition = (target: number): void => {
    const left = target * step();
    stopAnimation();
    applyCurrent(target);

    if (reduceMotion.matches) {
      track.scrollLeft = left;
      return;
    }

    const start = track.scrollLeft;
    const delta = left - start;
    if (Math.abs(delta) < 1) return;

    const duration = Math.min(520, 280 + Math.abs(delta) * 0.25);
    const startedAt = performance.now();
    track.style.scrollSnapType = "none";

    const tick = (now: number): void => {
      const progress = Math.min(1, (now - startedAt) / duration);
      track.scrollLeft = start + delta * (1 - Math.pow(1 - progress, 3));

      if (progress < 1) {
        animation = window.requestAnimationFrame(tick);
      } else {
        animation = 0;
        track.scrollLeft = left;
        track.style.scrollSnapType = "";
      }
    };

    animation = window.requestAnimationFrame(tick);
  };

  const align = (): void => {
    if (step() <= 0) return;
    stopAnimation();
    track.scrollLeft = current * step();
  };

  const goTo = (position: number, shouldAnnounce = true): void => {
    const target = Math.max(0, Math.min(position, lastIndex));
    scrollToPosition(target);
    if (shouldAnnounce) announce(target);
    schedule();
  };

  const shouldRun = (): boolean =>
    !userPaused && inView && !hovering && !focused && !document.hidden && slides.length > 1;

  const clearTimer = (): void => {
    if (!timer) return;
    window.clearTimeout(timer);
    timer = 0;
  };

  const schedule = (): void => {
    clearTimer();
    if (!shouldRun()) return;

    timer = window.setTimeout(() => {
      timer = 0;
      goTo(current >= lastIndex ? startIndex : current + 1, false);
    }, interval);
  };

  const sync = (): void => {
    if (animation) return;
    const size = step();
    if (size <= 0) return;
    applyCurrent(Math.round(track.scrollLeft / size));
  };

  const requestSync = (): void => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      sync();
    });
  };

  const setPaused = (paused: boolean): void => {
    userPaused = paused;
    if (toggle) {
      toggle.dataset.state = paused ? "paused" : "playing";
      toggle.setAttribute("aria-label", paused ? playLabel : pauseLabel);
    }
    schedule();
  };

  track.addEventListener("scroll", requestSync, { passive: true });
  window.addEventListener("resize", () => {
    align();
    requestSync();
  });
  window.addEventListener("load", () => {
    align();
    requestSync();
  });

  for (const type of ["pointerdown", "wheel", "touchstart"] as const) {
    track.addEventListener(type, stopAnimation, { passive: true });
  }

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

  toggle?.addEventListener("click", () => setPaused(!userPaused));

  root.addEventListener("pointerenter", () => {
    hovering = true;
    schedule();
  });
  root.addEventListener("pointerleave", () => {
    hovering = false;
    schedule();
  });
  root.addEventListener("focusin", () => {
    focused = true;
    schedule();
  });
  root.addEventListener("focusout", () => {
    window.setTimeout(() => {
      focused = root.contains(document.activeElement);
      schedule();
    }, 0);
  });

  document.addEventListener("visibilitychange", schedule);

  reduceMotion.addEventListener("change", (event) => {
    if (event.matches) setPaused(true);
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        schedule();
      },
      { threshold: 0.15 },
    );
    observer.observe(root);
  } else {
    inView = true;
  }

  applyCurrent(startIndex);
  align();
  setPaused(userPaused);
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
