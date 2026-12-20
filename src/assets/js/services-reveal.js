// Servicios scroll reveal (M05-04-SV-01, PD-71).
// Native ES module, no dependency, no network, no storage, no events dispatched.

function setupServicesReveal() {
  const section = document.querySelector(".sm-services-section");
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
  // transition (0.3 s) is never slowed by it (PD-71 / PD-68).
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

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupServicesReveal);
} else {
  setupServicesReveal();
}
