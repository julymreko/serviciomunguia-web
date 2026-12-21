// Zonas de cobertura validator (M05-02-CV-01, PD-65/PD-66).
// Native ES module, no dependency. Ports the behavior of the WordPress plugin
// `servicio-munguia-cobertura` (assets/js/sm-coverage-validator.js) to the
// results panel of the PM-approved mockup (contract r1 §3.2/§3.3) and the
// coverage Worker `GET /api/coverage/:cp` (M05-01-CV-01/CV-02).
//
// Strings reused verbatim from the plugin script (see report for source lines):
//   invalid CP, loading, generic/network error, unrecognized response, and the
//   success / notice status messages. Everything else is static mockup text.

const STRINGS = {
  invalidCp: "Escribe un código postal de cinco números.",
  loadingButton: "Consultando…",
  loadingStatus: "Consultando cobertura…",
  buttonDefault: "Consultar cobertura",
  genericError: "No fue posible consultar la cobertura.",
  unrecognized: "La respuesta del validador no es reconocida.",
  successStatus: "Cobertura localizada. Confirma tu colonia o asentamiento.",
  noticeStatus: "La ubicación requiere cotización personalizada.",
};

const MOCKUP = {
  chipCovered: "Sí tenemos cobertura en tu zona",
  chipCustom: "Cotización personalizada",
  tileZone: "Zona de servicio",
  tileFee: "Tarifa de diagnóstico",
  tileTravel: "Traslado promedio",
  confirmedLabel: "Tu colonia",
  ctaCovered: "Agendar diagnóstico",
  ctaCustom: "Solicitar cotización",
  selectionTitle: "Confirma tu ubicación",
  selectionIntro:
    "Tu código postal tiene varios tipos de asentamiento. Elige el tuyo y después tu colonia.",
  typeLabel: "Tipo de asentamiento",
  typePlaceholder: "Selecciona una opción",
  colonyLabel: "Colonia o asentamiento",
  colonyPlaceholder: "Selecciona tu colonia",
  helper: "Elige tu colonia para continuar.",
  customTitle: "Revisaremos personalmente tu ubicación",
  customParagraph:
    "Tu código postal requiere validación y cotización personalizada. Continúa con la solicitud y confirmamos disponibilidad, tiempo y tarifa.",
  customNote:
    "La cobertura, la disponibilidad, el tiempo estimado y la tarifa de diagnóstico se confirman antes de agendar.",
};

// Static Lucide-style SVG markup. No API data ever reaches these strings.
const SVG = {
  check:
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search:
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2"/><path d="M21 21l-4.35-4.35" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mapPin:
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10" r="3" stroke="currentColor" stroke-width="2"/></svg>',
  banknote:
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="2" y="6" width="20" height="12" rx="2" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2" stroke="currentColor" stroke-width="2"/><path d="M6 12h.01M18 12h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  clock:
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/><path d="M12 6v6l4 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevron:
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (typeof text === "string") element.textContent = text;
  return element;
}

function createIcon(name, className) {
  const wrap = document.createElement("span");
  if (className) wrap.className = className;
  wrap.innerHTML = SVG[name];
  return wrap;
}

let selectIdCounter = 0;

function initializeValidator(validator) {
  const form = validator.querySelector("[data-sm-coverage-form]");
  const input = validator.querySelector("[data-sm-postal-code]");
  const submit = validator.querySelector("[data-sm-submit]");
  const status = validator.querySelector("[data-sm-status]");
  const result = validator.querySelector("[data-sm-result]");
  const endpoint = validator.getAttribute("data-endpoint");

  if (!form || !input || !submit || !status || !result || !endpoint) {
    return;
  }

  const staticHelper = validator.querySelector(".sm-zone-validator__helper");

  let requestController = null;
  let currentCoverage = null;

  function setStatus(message, state) {
    status.textContent = message || "";
    if (state) {
      status.setAttribute("data-state", state);
    } else {
      status.removeAttribute("data-state");
    }
  }

  function setLoading(loading) {
    submit.disabled = loading;
    submit.textContent = loading ? STRINGS.loadingButton : STRINGS.buttonDefault;
  }

  function clearResult() {
    currentCoverage = null;
    result.replaceChildren();
    result.hidden = true;
    if (staticHelper) staticHelper.hidden = false;
  }

  function emit(name, detail) {
    validator.dispatchEvent(
      new CustomEvent(name, { bubbles: true, detail })
    );
  }

  function emitSelection(type, settlement) {
    if (!currentCoverage) return;
    const data = currentCoverage;
    emit("sm:coverage-selected", {
      coverage: data,
      settlement_type: type,
      settlement,
      postal_code: data.postal_code,
      state: { code: data.state.code, name: data.state.name },
      municipality: {
        code: data.municipality.code,
        name: data.municipality.name,
      },
      zone: { key: data.zone.key, name: data.zone.name },
      visit_fee: data.zone.visit_fee,
      travel_time_approx_minutes: data.zone.travel_time_approx_minutes,
    });
  }

  function createCta(label, href, enabled) {
    const cta = document.createElement("a");
    cta.className = "sm-zone-result__cta";
    cta.textContent = label;
    if (enabled) {
      cta.setAttribute("href", href || "#agendar-diagnostico");
    } else {
      cta.setAttribute("aria-disabled", "true");
    }
    return cta;
  }

  function setCtaEnabled(cta, enabled, href) {
    if (enabled) {
      cta.setAttribute("href", href || "#agendar-diagnostico");
      cta.removeAttribute("aria-disabled");
    } else {
      cta.removeAttribute("href");
      cta.setAttribute("aria-disabled", "true");
    }
  }

  function createConfirmedRow(settlementName, typeName) {
    const row = createElement("div", "sm-zone-result__confirmed");
    row.appendChild(createIcon("check", "sm-zone-result__confirmed-icon"));
    row.appendChild(
      createElement("span", "sm-zone-result__confirmed-label", MOCKUP.confirmedLabel)
    );
    row.appendChild(
      createElement(
        "span",
        "sm-zone-result__confirmed-value",
        `${settlementName} · ${typeName}`
      )
    );
    return row;
  }

  function createChips(stateLabel, stateIcon, postalCode) {
    const chips = createElement("div", "sm-zone-result__chips");
    const stateChip = createElement("span", "sm-zone-result__chip");
    stateChip.appendChild(createIcon(stateIcon, "sm-zone-result__chip-icon"));
    stateChip.appendChild(document.createTextNode(stateLabel));
    chips.appendChild(stateChip);
    chips.appendChild(
      createElement("span", "sm-zone-result__chip sm-zone-result__chip--code", `CP ${postalCode}`)
    );
    return chips;
  }

  function createTiles(data) {
    const tiles = createElement("div", "sm-zone-result__tiles");

    const definitions = [
      { icon: "mapPin", label: MOCKUP.tileZone, value: `Zona ${data.zone.key}` },
      {
        icon: "banknote",
        label: MOCKUP.tileFee,
        value: `$${Number(data.zone.visit_fee).toLocaleString("es-MX")} MXN`,
      },
      {
        icon: "clock",
        label: MOCKUP.tileTravel,
        value: `${Number(data.zone.travel_time_approx_minutes)} min`,
      },
    ];

    definitions.forEach((definition) => {
      const tile = createElement("div", "sm-zone-result__tile");
      tile.appendChild(createIcon(definition.icon, "sm-zone-result__tile-badge"));
      const text = createElement("div", "sm-zone-result__tile-text");
      text.appendChild(
        createElement("span", "sm-zone-result__tile-label", definition.label)
      );
      text.appendChild(
        createElement("span", "sm-zone-result__tile-value", definition.value)
      );
      tile.appendChild(text);
      tiles.appendChild(tile);
    });

    return tiles;
  }

  function createSelectField(labelText, placeholderText, options, disabled) {
    const field = createElement("div", "sm-zone-result__select-field");

    const label = createElement("label", "sm-zone-result__select-label", labelText);
    const wrap = createElement("div", "sm-zone-result__select-wrap");

    const select = document.createElement("select");
    select.className = "sm-zone-result__select";
    select.id = `sm-coverage-select-${++selectIdCounter}`;

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = placeholderText;
    select.appendChild(placeholder);

    options.forEach((option) => {
      const optionEl = document.createElement("option");
      optionEl.value = option.value;
      optionEl.textContent = option.label;
      select.appendChild(optionEl);
    });

    select.disabled = disabled;
    label.htmlFor = select.id;

    wrap.appendChild(select);
    wrap.appendChild(createIcon("chevron", "sm-zone-result__select-chevron"));

    field.appendChild(label);
    field.appendChild(wrap);

    return { field, select };
  }

  function renderStandardCoverage(data) {
    currentCoverage = data;

    const card = createElement("article", "sm-zone-result");
    card.appendChild(createChips(MOCKUP.chipCovered, "check", data.postal_code));

    const title = createElement(
      "h3",
      "sm-zone-result__title",
      `${data.municipality.name}, ${data.state.name}`
    );
    card.appendChild(title);

    card.appendChild(createTiles(data));

    const paragraph = createElement(
      "p",
      "sm-zone-result__paragraph",
      data.zone.short_description
    );
    card.appendChild(paragraph);

    const divider = createElement("hr", "sm-zone-result__divider");
    card.appendChild(divider);

    const types = data.settlement_types;
    const singleSettlement =
      types.length === 1 && types[0].settlements.length === 1;

    let singleType = null;
    let singleSettlementObj = null;

    if (singleSettlement) {
      singleType = types[0];
      singleSettlementObj = singleType.settlements[0];
      card.appendChild(createConfirmedRow(singleSettlementObj.name, singleType.name));
      card.appendChild(
        createCta(MOCKUP.ctaCovered, "#agendar-diagnostico", true)
      );
    } else {
      const selection = createElement("div", "sm-zone-result__selection");
      selection.appendChild(
        createElement("h4", "sm-zone-result__selection-title", MOCKUP.selectionTitle)
      );

      if (types.length > 1) {
        selection.appendChild(
          createElement(
            "p",
            "sm-zone-result__selection-intro",
            MOCKUP.selectionIntro
          )
        );
      }

      let typeSelect = null;
      if (types.length > 1) {
        const typeField = createSelectField(
          MOCKUP.typeLabel,
          MOCKUP.typePlaceholder,
          types.map((type) => ({
            value: type.code,
            label: `${type.name} (${type.settlement_count})`,
          })),
          false
        );
        typeSelect = typeField.select;
        selection.appendChild(typeField.field);
      }

      const colonyField = createSelectField(
        MOCKUP.colonyLabel,
        MOCKUP.colonyPlaceholder,
        [],
        types.length > 1
      );
      const colonySelect = colonyField.select;
      selection.appendChild(colonyField.field);

      const helper = createElement("p", "sm-zone-result__helper", MOCKUP.helper);
      const confirmedWrap = createElement("div", "sm-zone-result__confirmed-wrap");
      confirmedWrap.hidden = true;

      const cta = createCta(MOCKUP.ctaCovered, null, false);

      const repopulateColonies = (typeCode) => {
        const selectedType = types.find((type) => type.code === typeCode);
        colonySelect.replaceChildren();

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = MOCKUP.colonyPlaceholder;
        colonySelect.appendChild(placeholder);

        if (!selectedType) {
          colonySelect.disabled = true;
          return;
        }

        selectedType.settlements.forEach((settlement) => {
          const option = document.createElement("option");
          option.value = settlement.slug;
          option.textContent = settlement.name;
          colonySelect.appendChild(option);
        });

        colonySelect.disabled = false;
      };

      const resetChoice = () => {
        confirmedWrap.replaceChildren();
        confirmedWrap.hidden = true;
        helper.hidden = false;
        setCtaEnabled(cta, false);
      };

      const settle = () => {
        const typeCode = typeSelect ? typeSelect.value : types[0].code;
        const colonySlug = colonySelect.value;
        const selectedType = types.find((type) => type.code === typeCode);
        if (!selectedType || !colonySlug) return;
        const selectedSettlement = selectedType.settlements.find(
          (settlement) => settlement.slug === colonySlug
        );
        if (!selectedSettlement) return;

        confirmedWrap.replaceChildren(
          createConfirmedRow(selectedSettlement.name, selectedType.name)
        );
        confirmedWrap.hidden = false;
        helper.hidden = true;
        setCtaEnabled(cta, true, "#agendar-diagnostico");
        emitSelection(selectedType, selectedSettlement);
      };

      if (typeSelect) {
        typeSelect.addEventListener("change", () => {
          resetChoice();
          repopulateColonies(typeSelect.value);
          colonySelect.value = "";
        });
      }

      colonySelect.addEventListener("change", settle);

      if (types.length === 1) {
        repopulateColonies(types[0].code);
      }

      selection.appendChild(confirmedWrap);
      selection.appendChild(helper);
      card.appendChild(selection);
      card.appendChild(cta);
    }

    const panel = createElement("div", "sm-zone-result__panel");
    panel.appendChild(card);
    result.replaceChildren(panel);
    result.hidden = false;
    if (staticHelper) staticHelper.hidden = true;
    setStatus(STRINGS.successStatus, "success");

    emit("sm:coverage-found", { coverage: data });

    if (singleSettlement) {
      emitSelection(singleType, singleSettlementObj);
    }
  }

  function renderCustomQuote(data) {
    const card = createElement("article", "sm-zone-result");

    card.appendChild(createChips(MOCKUP.chipCustom, "search", data.postal_code));
    card.appendChild(createIcon("search", "sm-zone-result__badge"));
    card.appendChild(
      createElement("h3", "sm-zone-result__title", MOCKUP.customTitle)
    );
    card.appendChild(
      createElement("p", "sm-zone-result__paragraph", MOCKUP.customParagraph)
    );
    card.appendChild(createCta(MOCKUP.ctaCustom, "#agendar-diagnostico", true));
    card.appendChild(
      createElement("p", "sm-zone-result__note", MOCKUP.customNote)
    );

    const panel = createElement("div", "sm-zone-result__panel");
    panel.appendChild(card);
    result.replaceChildren(panel);
    result.hidden = false;
    if (staticHelper) staticHelper.hidden = true;
    setStatus(STRINGS.noticeStatus, "notice");

    emit("sm:coverage-custom-quote", {
      postal_code: data.postal_code,
      response: data,
    });
  }

  function requestCoverage(postalCode) {
    if (requestController) {
      requestController.abort();
    }

    requestController = new AbortController();

    return fetch(endpoint + encodeURIComponent(postalCode), {
      method: "GET",
      credentials: "same-origin",
      headers: { Accept: "application/json" },
      signal: requestController.signal,
    }).then((response) =>
      response.json().then((data) => {
        if (!response.ok) {
          const error = new Error(
            data && data.message ? data.message : STRINGS.genericError
          );
          error.isApiMessage = true;
          throw error;
        }
        return data;
      })
    );
  }

  input.addEventListener("input", () => {
    const digits = input.value.replace(/\D/g, "").slice(0, 5);
    if (input.value !== digits) {
      input.value = digits;
    }
    input.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const postalCode = input.value.trim();

    clearResult();

    if (!/^\d{5}$/.test(postalCode)) {
      input.setAttribute("aria-invalid", "true");
      setStatus(STRINGS.invalidCp, "error");
      input.focus();
      return;
    }

    setLoading(true);
    setStatus(STRINGS.loadingStatus, "loading");

    requestCoverage(postalCode)
      .then((data) => {
        if (data.status === "standard_coverage") {
          renderStandardCoverage(data);
          return;
        }
        if (data.status === "custom_quote") {
          renderCustomQuote(data);
          return;
        }
        const error = new Error(STRINGS.unrecognized);
        error.isApiMessage = true;
        throw error;
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        clearResult();
        setStatus(
          error.isApiMessage ? error.message : STRINGS.genericError,
          "error"
        );
      })
      .finally(() => {
        setLoading(false);
      });
  });
}

function setupCoverageReveal() {
  const section = document.querySelector(".sm-zone-section");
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
  // transition (0.3 s) is never slowed by it (PD-68 decision 3).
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

function initializeAll() {
  document
    .querySelectorAll("[data-sm-coverage-validator]")
    .forEach(initializeValidator);
  setupCoverageReveal();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeAll);
} else {
  initializeAll();
}
