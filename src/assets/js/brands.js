// Marcas section: search highlight + scroll reveal (M05-03-MA-01, PD-69).
// Native ES module, no dependency, no network, no storage, no events dispatched.

const STRINGS = {
  idle: "Atendemos todas las marcas. Escribe la tuya para ubicarla en la lista.",
  matchPrefix: "Sí atendemos ",
  matchSuffix: ".",
  noMatch:
    "Esa marca no aparece en la lista, pero atendemos todas las marcas. Indícanos cuál es al agendar tu diagnóstico.",
};

function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function setupBrandsSearch() {
  const search = document.querySelector(".sm-brands-search");
  if (!search) return;

  const input = search.querySelector("#sm-brands-query");
  const status = search.querySelector(".sm-brands-search__status");
  if (!input || !status) return;

  const chips = Array.from(document.querySelectorAll("[data-sm-brand]"));

  const setStatus = (message, isMatch) => {
    status.textContent = message;
    status.classList.toggle("is-match", isMatch);
  };

  const applyQuery = (value) => {
    const query = normalize(value);

    if (query.length < 2) {
      chips.forEach((chip) => chip.classList.remove("is-match"));
      setStatus(STRINGS.idle, false);
      return;
    }

    const matched = chips.filter((chip) =>
      normalize(chip.getAttribute("data-sm-brand")).includes(query)
    );

    chips.forEach((chip) =>
      chip.classList.toggle("is-match", matched.includes(chip))
    );

    if (matched.length > 0) {
      const names = matched.map((chip) => chip.getAttribute("data-sm-brand"));
      setStatus(STRINGS.matchPrefix + names.join(", ") + STRINGS.matchSuffix, true);
    } else {
      setStatus(STRINGS.noMatch, false);
    }
  };

  search.hidden = false;
  setStatus(STRINGS.idle, false);

  input.addEventListener("input", () => applyQuery(input.value));
}

function setupBrandsReveal() {
  const section = document.querySelector(".sm-brands-section");
  if (!section) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const targets = Array.from(section.querySelectorAll("[data-sm-reveal]"));

  if (targets.length === 0) return;

  // Progressive enhancement: reveal only when motion is allowed and
  // IntersectionObserver exists. Otherwise everything stays visible.
  if (reduceMotion.matches || typeof IntersectionObserver === "undefined") {
    return;
  }

  const isInViewport = (element) => {
    const rect = element.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
  };

  // Release the reveal transition once it has finished so the card hover
  // transition (0.3 s) is never slowed by it (PD-69 / PD-68).
  const releaseReveal = (target) => {
    const onEnd = (event) => {
      if (event.target !== target) return;
      if (event.propertyName !== "opacity" && event.propertyName !== "transform") {
        return;
      }
      target.removeEventListener("transitionend", onEnd);
      target.removeAttribute("data-sm-reveal");
    };
    target.addEventListener("transitionend", onEnd);
  };

  const pending = [];

  // Deep link / reload: pre-reveal anything already on screen so the
  // enhancement never hides first-paint content.
  targets.forEach((target) => {
    if (isInViewport(target)) {
      target.classList.add("is-revealed");
      target.removeAttribute("data-sm-reveal");
    } else {
      pending.push(target);
    }
  });

  if (pending.length > 0) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        obs.unobserve(entry.target);
        releaseReveal(entry.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.15 });

    pending.forEach((target) => observer.observe(target));
  }

  section.classList.add("is-enhanced");
}

function initializeBrands() {
  setupBrandsSearch();
  setupBrandsReveal();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeBrands);
} else {
  initializeBrands();
}
