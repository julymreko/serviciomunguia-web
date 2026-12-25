// "Agendar diagnóstico" booking assistant (M05-08-AG-01, PD-77).
// Native ES module, no dependency, no network, no storage. Imports the pure
// validation module. Progressive enhancement: without JavaScript only the
// start-state info card is visible (the "Iniciar solicitud" button is hidden
// in HTML and un-hidden here).
import {
  COUNTRIES,
  flagEmoji,
  formatPhone,
  getCountry,
  MESSAGES,
  phonePlaceholder,
  stripDialPrefix,
  toE164,
  validateField,
} from "./booking-validation.js";
import {
  colonyOptions,
  coverageLine,
  municipalityText,
  zoneSummary,
} from "./booking-coverage.js";

const STEP_NAMES = ["Tipo de servicio", "Ubicación", "Equipo", "Tus datos"];
const STEP_FIELDS = {
  1: ["service"],
  2: ["postal_code", "state_municipality", "colony", "street", "exterior_number", "interior_number", "references"],
  3: ["brand", "brand_other", "issue"],
  4: ["name", "phone", "email", "privacy_accepted"],
};
const SERVICE_LABELS = {
  lavadora: "Lavadora",
  refrigerador: "Refrigerador",
  mantenimiento: "Mantenimiento preventivo",
};
const SCHEDULE_LABELS = {
  none: "Sin preferencia",
  morning: "Mañana (9:00 – 13:00)",
  afternoon: "Tarde (13:00 – 18:00)",
};
const FIELD_ERROR = {
  service: "sm-booking-err-service",
  postal_code: "sm-booking-err-cp",
  state_municipality: "sm-booking-err-municipality",
  colony: "sm-booking-err-colony",
  street: "sm-booking-err-street",
  exterior_number: "sm-booking-err-ext",
  interior_number: "sm-booking-err-int",
  references: "sm-booking-err-ref",
  brand: "sm-booking-err-brand",
  brand_other: "sm-booking-err-brand-other",
  issue: "sm-booking-err-issue",
  name: "sm-booking-err-name",
  phone: "sm-booking-err-phone",
  email: "sm-booking-err-email",
  privacy_accepted: "sm-booking-err-privacy",
};

const COVERAGE_STRINGS = {
  municipalityIdlePlaceholder: "Se completa con el código postal",
  colonyPlaceholder: "Selecciona tu colonia",
  loading: "Consultando cobertura…",
  customTitle: "Revisaremos personalmente tu ubicación",
  customText:
    "Tu código postal requiere validación y cotización personalizada. Continúa con la solicitud y confirmamos disponibilidad, tiempo y tarifa.",
  customNote:
    "Revisa que tu código postal sea correcto. Si lo es, escribe tu estado y municipio o alcaldía y tu colonia para continuar.",
  unavailableTitle: "No fue posible consultar la cobertura.",
  unavailableNote:
    "Puedes continuar: escribe tu estado y municipio o alcaldía y tu colonia. Confirmaremos la cobertura antes de agendar.",
};

// Approved send strings (PD-80 Decision 3).
const SEND_MESSAGES = {
  sending: "Enviando…",
  rateLimited:
    "Ya recibimos varias solicitudes tuyas. Para continuar, escríbenos por WhatsApp o llámanos.",
  failed:
    "No pudimos enviar tu solicitud. Intenta de nuevo o contáctanos por WhatsApp o teléfono.",
};

const TURNSTILE_API_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__smBookingTurnstileReady";
const TURNSTILE_READY = "__smBookingTurnstileReady";
const SEND_TIMEOUT_MS = 15000;
const FOLIO_RE = /^SM-\d{4}-\d{6}$/;

function initializeBooking() {
  const section = document.querySelector("[data-sm-booking]");
  if (!section) return;

  const startBlock = section.querySelector("[data-sm-booking-start]");
  const openButton = section.querySelector("[data-sm-booking-open]");
  const assistant = section.querySelector("[data-sm-booking-assistant]");
  const stepsHeader = section.querySelector(".sm-booking-steps");
  const kicker = section.querySelector("[data-sm-booking-kicker]");
  const progress = section.querySelector("[data-sm-booking-progress]");
  const progressBar = section.querySelector("[data-sm-booking-progress-bar]");
  const summaryError = section.querySelector("[data-sm-booking-summary-error]");
  const backButton = section.querySelector("[data-sm-booking-back]");
  const nextButton = section.querySelector("[data-sm-booking-next]");
  const footer = section.querySelector("[data-sm-booking-footer]");
  const confirmation = section.querySelector("[data-sm-booking-confirmation]");
  const confirmationTitle = section.querySelector("[data-sm-booking-confirmation-title]");
  const confirmationText = section.querySelector("[data-sm-booking-confirmation-text]");
  const notch = section.querySelector("[data-sm-booking-notch]");
  const notchStep = section.querySelector("[data-sm-booking-notch-step]");
  const sheet = section.querySelector("[data-sm-booking-sheet]");
  const sheetSummary = section.querySelector("[data-sm-booking-sheet-summary]");
  const countryLabelEl = section.querySelector("[data-sm-booking-country-label]");
  const countrySelect = section.querySelector("[data-sm-booking-country-select]");
  const phoneInput = section.querySelector("#sm-booking-phone");
  const privacyInput = section.querySelector("#sm-booking-privacy");
  const honeypot = section.querySelector('[name="website"]');
  const brandOtherWrap = section.querySelector("[data-sm-booking-brand-other]");
  const brandOtherInput = section.querySelector("#sm-booking-brand-other");
  const cpInput = section.querySelector("#sm-booking-cp");
  const municipalityInput = section.querySelector("#sm-booking-municipality");
  const municipalityHelper = section.querySelector("#sm-booking-helper-municipality");
  const colonyLabel = section.querySelector('label[for="sm-booking-colony"]');
  const colonyInput = section.querySelector("#sm-booking-colony");
  const colonySelect = section.querySelector("#sm-booking-colony-select");
  const coverageNotice = section.querySelector("[data-sm-booking-coverage]");
  const coverageNoticeTitle = section.querySelector("[data-sm-booking-coverage-title]");
  const coverageNoticeText = section.querySelector("[data-sm-booking-coverage-text]");
  const coverageNoticeNote = section.querySelector("[data-sm-booking-coverage-note]");
  const coverageConfirmed = section.querySelector("[data-sm-booking-coverage-confirmed]");
  const coverageLineEl = section.querySelector("[data-sm-booking-coverage-line]");
  const turnstileContainer = section.querySelector("[data-sm-booking-turnstile]");
  const sendError = section.querySelector("[data-sm-booking-send-error]");
  const sendErrorText = section.querySelector("[data-sm-booking-send-error-text]");

  const state = {
    step: 1,
    firstStep: 1,
    service: "",
    brand: "",
    phoneCountry: "MX",
    started: false,
    done: false,
    sheetOpen: false,
    errors: {},
    tried: false,
    coverage: null,
    coverageStatus: "idle",
    zone: null,
    settlementTypeCode: "",
    settlementTypeName: "",
    settlementSlug: "",
    fromCobertura: false,
    lastCp: "",
    requestController: null,
    requestSeq: 0,
    pendingCobertura: null,
    sending: false,
    turnstileToken: "",
    turnstileWidgetId: null,
    turnstileLoaded: false,
    submissionId: "",
    lastPayloadJson: "",
    sendController: null,
    sendSeq: 0,
  };

  const reduceMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const inputFor = (field) => section.querySelector(`[name="${field}"]`);

  const colonyControl = () => (colonySelect.hidden ? colonyInput : colonySelect);

  function getFieldValue(field) {
    switch (field) {
      case "service":
        return state.service;
      case "brand":
        return state.brand;
      case "phone":
        return phoneInput.value;
      case "privacy_accepted":
        return privacyInput.checked;
      default:
        return inputFor(field) ? inputFor(field).value : "";
    }
  }

  function setFieldError(field, message) {
    if (message) {
      state.errors[field] = message;
    } else {
      delete state.errors[field];
    }
    const errorEl = document.getElementById(FIELD_ERROR[field]);
    if (errorEl) {
      errorEl.textContent = message || "";
    }
    const input =
      field === "phone" ? phoneInput : field === "colony" ? colonyControl() : inputFor(field);
    if (input) {
      if (message) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
    }
    renderSummaryError();
  }

  function renderSummaryError() {
    if (!Object.values(state.errors).some(Boolean)) state.tried = false;
    const text = state.tried ? MESSAGES.summary : "";
    if (summaryError.textContent !== text) summaryError.textContent = text;
  }

  function clearAllErrors() {
    state.errors = {};
    state.tried = false;
    Object.keys(FIELD_ERROR).forEach((field) => {
      const errorEl = document.getElementById(FIELD_ERROR[field]);
      if (errorEl) errorEl.textContent = "";
    });
    section
      .querySelectorAll("[aria-invalid]")
      .forEach((el) => el.removeAttribute("aria-invalid"));
    renderSummaryError();
  }

  function validateStep(step) {
    let allValid = true;
    for (const field of STEP_FIELDS[step]) {
      const message = validateField(field, getFieldValue(field), {
        brand: state.brand,
        phone_country: state.phoneCountry,
      });
      setFieldError(field, message);
      if (message) allValid = false;
    }
    return allValid;
  }

  function focusElement(element) {
    if (element) element.focus();
  }

  function focusFirstInvalid(step) {
    for (const field of STEP_FIELDS[step]) {
      if (!state.errors[field]) continue;
      if (field === "service") {
        focusElement(section.querySelector("[data-sm-booking-service]"));
      } else if (field === "brand") {
        focusElement(section.querySelector("[data-sm-booking-brand]"));
      } else if (field === "phone") {
        focusElement(phoneInput);
      } else if (field === "colony") {
        focusElement(colonyControl());
      } else if (field === "privacy_accepted") {
        focusElement(privacyInput);
      } else {
        focusElement(inputFor(field));
      }
      return;
    }
  }

  function focusStepHeading() {
    focusElement(
      section.querySelector(`[data-sm-booking-step="${state.step}"] .sm-booking-step__title`)
    );
  }

  function setSummaryValue(key, text) {
    section
      .querySelectorAll(`[data-sm-booking-value="${key}"]`)
      .forEach((el) => {
        el.textContent = text;
      });
  }

  function buildLocation() {
    const street = getFieldValue("street").trim();
    const ext = getFieldValue("exterior_number").trim();
    const int = getFieldValue("interior_number").trim();
    const colony = getFieldValue("colony").trim();
    const municipality = getFieldValue("state_municipality").trim();
    const cp = getFieldValue("postal_code").trim();

    const parts = [];
    const firstLine = [street, ext, int ? `int. ${int}` : ""]
      .filter(Boolean)
      .join(" ");
    if (firstLine) parts.push(firstLine);
    if (colony) parts.push(colony);
    if (municipality) parts.push(municipality);

    if (parts.length === 0 && /^\d{5}$/.test(cp)) {
      return `CP ${cp}`;
    }
    return parts.join(", ") || "Por indicar";
  }

  function buildEquipment() {
    if (!state.brand) return "Por indicar";
    if (state.brand === "Otra") {
      const other = getFieldValue("brand_other").trim();
      return other || "Por indicar";
    }
    return state.brand;
  }

  function buildContact() {
    const parts = [];
    const name = getFieldValue("name").trim();
    if (name) parts.push(name);
    const digits = phoneInput.value.replace(/\D/g, "");
    if (digits) {
      const country = getCountry(state.phoneCountry);
      parts.push(`+${country.dial} ${formatPhone(digits, state.phoneCountry)}`);
    }
    const email = getFieldValue("email").trim();
    if (email) parts.push(email);
    return parts.join("\n") || "Por indicar";
  }

  function updateSummary() {
    setSummaryValue(
      "service",
      state.service ? SERVICE_LABELS[state.service] : "Por indicar"
    );
    setSummaryValue("location", buildLocation());
    setSummaryValue("equipment", buildEquipment());
    setSummaryValue(
      "preferred_time",
      state.step >= 4 || state.done
        ? SCHEDULE_LABELS[getFieldValue("preferred_time")] || "Sin preferencia"
        : "Por indicar"
    );
    setSummaryValue("contact", buildContact());

    const showZone = zoneRowVisible();
    section.querySelectorAll("[data-sm-booking-zone-row]").forEach((el) => {
      el.hidden = !showZone;
    });
    setSummaryValue(
      "zone",
      showZone && state.zone ? zoneSummary(state.zone) : "Por indicar"
    );
  }

  function syncServiceButtons() {
    section
      .querySelectorAll("[data-sm-booking-service]")
      .forEach((btn) => {
        btn.setAttribute(
          "aria-pressed",
          String(btn.getAttribute("data-sm-booking-service") === state.service)
        );
      });
  }

  function syncBrandButtons() {
    section.querySelectorAll("[data-sm-booking-brand]").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.getAttribute("data-sm-booking-brand") === state.brand)
      );
    });
  }

  function updateCountryDisplay() {
    const country = getCountry(state.phoneCountry);
    countryLabelEl.textContent = `${flagEmoji(country.iso)} +${country.dial}`;
  }

  function populateCountrySelect() {
    const americas = countrySelect.querySelector('optgroup[label="América"]');
    const europe = countrySelect.querySelector('optgroup[label="Europa"]');
    americas.innerHTML = "";
    europe.innerHTML = "";
    for (const country of COUNTRIES) {
      const option = document.createElement("option");
      option.value = country.iso;
      option.textContent = `${flagEmoji(country.iso)} ${country.name} +${country.dial}`;
      if (country.iso === "MX") option.selected = true;
      (country.region === "europe" ? europe : americas).appendChild(option);
    }
  }

  function setColonyMode(mode) {
    const useSelect = mode === "select";
    colonyInput.hidden = useSelect;
    colonySelect.hidden = !useSelect;
    colonyLabel.htmlFor = useSelect ? colonySelect.id : colonyInput.id;
  }

  function flatColonyOptions() {
    return colonyOptions(state.coverage).flatMap((group) => group.options);
  }

  function populateColonySelect() {
    const groups = colonyOptions(state.coverage);
    colonySelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = COVERAGE_STRINGS.colonyPlaceholder;
    colonySelect.appendChild(placeholder);
    groups.forEach((group) => {
      if (groups.length > 1) {
        const optgroup = document.createElement("optgroup");
        optgroup.label = group.type;
        group.options.forEach((option) => {
          const el = document.createElement("option");
          el.value = option.value;
          el.textContent = option.label;
          optgroup.appendChild(el);
        });
        colonySelect.appendChild(optgroup);
      } else {
        group.options.forEach((option) => {
          const el = document.createElement("option");
          el.value = option.value;
          el.textContent = option.label;
          colonySelect.appendChild(el);
        });
      }
    });
    colonySelect.disabled = false;
  }

  function resetColonySelect() {
    colonySelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = COVERAGE_STRINGS.colonyPlaceholder;
    colonySelect.appendChild(placeholder);
    colonySelect.disabled = true;
    colonySelect.value = "";
  }

  function applyColonyOption(option) {
    colonyInput.value = option ? option.settlement : "";
    state.settlementTypeCode = option ? option.typeCode : "";
    state.settlementTypeName = option ? option.typeName : "";
    state.settlementSlug = option ? option.slug : "";
  }

  function selectColonyByRef(typeCode, slug) {
    const option = flatColonyOptions().find(
      (o) => o.typeCode === typeCode && o.slug === slug
    );
    if (option) {
      colonySelect.value = option.value;
      applyColonyOption(option);
    }
  }

  function preselectSingleColony() {
    const flat = flatColonyOptions();
    if (flat.length === 1) {
      colonySelect.value = flat[0].value;
      applyColonyOption(flat[0]);
    }
  }

  function renderNotice() {
    const status = state.coverageStatus;
    if (status === "loading") {
      coverageNotice.hidden = false;
      coverageNoticeTitle.textContent = "";
      coverageNoticeText.textContent = COVERAGE_STRINGS.loading;
      coverageNoticeNote.textContent = "";
    } else if (status === "custom_quote") {
      coverageNotice.hidden = false;
      coverageNoticeTitle.textContent = COVERAGE_STRINGS.customTitle;
      coverageNoticeText.textContent = COVERAGE_STRINGS.customText;
      coverageNoticeNote.textContent = COVERAGE_STRINGS.customNote;
    } else if (status === "unavailable") {
      coverageNotice.hidden = false;
      coverageNoticeTitle.textContent = COVERAGE_STRINGS.unavailableTitle;
      coverageNoticeText.textContent = "";
      coverageNoticeNote.textContent = COVERAGE_STRINGS.unavailableNote;
    } else {
      coverageNotice.hidden = true;
      coverageNoticeTitle.textContent = "";
      coverageNoticeText.textContent = "";
      coverageNoticeNote.textContent = "";
    }
  }

  function renderCoverage() {
    const status = state.coverageStatus;
    if (status === "standard_coverage") {
      municipalityInput.readOnly = true;
      municipalityInput.placeholder = "";
      municipalityInput.value = municipalityText(state.coverage);
    } else if (status === "idle" || status === "loading") {
      municipalityInput.readOnly = true;
      municipalityInput.placeholder = COVERAGE_STRINGS.municipalityIdlePlaceholder;
      municipalityInput.value = "";
    } else {
      municipalityInput.readOnly = false;
      municipalityInput.placeholder = "";
      municipalityInput.value = "";
    }

    const listMode =
      status === "standard_coverage" ||
      status === "idle" ||
      status === "loading";
    setColonyMode(listMode ? "select" : "input");

    if (status === "standard_coverage") {
      populateColonySelect();
      preselectSingleColony();
    } else if (status === "idle" || status === "loading") {
      resetColonySelect();
    }

    municipalityHelper.hidden = status !== "standard_coverage";

    const showConfirmed = status === "standard_coverage" && state.fromCobertura;
    coverageConfirmed.hidden = !showConfirmed;
    coverageLineEl.textContent = showConfirmed ? coverageLine(state.zone) : "";

    renderNotice();
  }

  function resetCoverageState() {
    state.coverage = null;
    state.coverageStatus = "idle";
    state.zone = null;
    state.settlementTypeCode = "";
    state.settlementTypeName = "";
    state.settlementSlug = "";
    state.fromCobertura = false;
    municipalityInput.value = "";
    colonyInput.value = "";
    colonySelect.value = "";
    setFieldError("state_municipality", "");
    setFieldError("colony", "");
  }

  function applyStandardCoverage(data) {
    state.coverage = data;
    state.coverageStatus = "standard_coverage";
    state.zone = data.zone;
    state.settlementTypeCode = "";
    state.settlementTypeName = "";
    state.settlementSlug = "";
    setFieldError("state_municipality", "");
    setFieldError("colony", "");
    renderCoverage();
    updateSummary();
  }

  function applyCustomQuote(data) {
    state.coverage = data;
    state.coverageStatus = "custom_quote";
    state.zone = null;
    state.settlementTypeCode = "";
    state.settlementTypeName = "";
    state.settlementSlug = "";
    setFieldError("state_municipality", "");
    setFieldError("colony", "");
    renderCoverage();
    updateSummary();
  }

  function applyUnavailable() {
    state.coverage = null;
    state.coverageStatus = "unavailable";
    state.zone = null;
    state.settlementTypeCode = "";
    state.settlementTypeName = "";
    state.settlementSlug = "";
    renderCoverage();
    updateSummary();
  }

  async function lookupCoverage(postalCode) {
    const seq = ++state.requestSeq;
    if (state.requestController) state.requestController.abort();
    const controller = new AbortController();
    state.requestController = controller;
    state.coverageStatus = "loading";
    renderCoverage();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`/api/coverage/${postalCode}`, {
        method: "GET",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error("coverage-error");
      }
      clearTimeout(timeout);
      if (seq !== state.requestSeq) return;
      if (data.status === "standard_coverage") {
        applyStandardCoverage(data);
      } else if (data.status === "custom_quote") {
        applyCustomQuote(data);
      } else {
        applyUnavailable();
      }
    } catch (error) {
      clearTimeout(timeout);
      if (seq !== state.requestSeq) return;
      applyUnavailable();
    }
  }

  function zoneRowVisible() {
    if (state.coverageStatus !== "standard_coverage" || !state.zone) return false;
    if (state.fromCobertura) return true;
    return getFieldValue("colony").trim() !== "" && state.step > 2;
  }

  function applyCoberturaPrefill({ postalCode, coverage, settlementTypeCode, settlementSlug }) {
    state.fromCobertura = true;
    if (coverage && coverage.status === "standard_coverage") {
      cpInput.value = coverage.postal_code || postalCode || "";
      state.lastCp = cpInput.value.replace(/\D/g, "");
      state.coverage = coverage;
      state.coverageStatus = "standard_coverage";
      state.zone = coverage.zone;
      state.settlementTypeCode = "";
      state.settlementTypeName = "";
      state.settlementSlug = "";
      renderCoverage();
      if (settlementTypeCode && settlementSlug) {
        selectColonyByRef(settlementTypeCode, settlementSlug);
      }
    } else {
      cpInput.value = postalCode || "";
      state.lastCp = cpInput.value.replace(/\D/g, "");
      state.coverage = coverage || null;
      state.coverageStatus = "custom_quote";
      state.zone = null;
      state.settlementTypeCode = "";
      state.settlementTypeName = "";
      state.settlementSlug = "";
      renderCoverage();
    }
    updateSummary();
  }

  function render() {
    kicker.textContent = `${state.step}/4 · ${STEP_NAMES[state.step - 1]}`;
    progress.setAttribute("aria-valuenow", String(state.step));
    progressBar.style.width = `${state.step * 25}%`;

    section.querySelectorAll("[data-sm-booking-step]").forEach((panel) => {
      panel.hidden =
        panel.getAttribute("data-sm-booking-step") !== String(state.step) ||
        state.done;
    });

    stepsHeader.hidden = state.done;
    confirmation.hidden = !state.done;
    footer.hidden = state.done;

    backButton.hidden = state.step <= state.firstStep;
    nextButton.textContent = state.sending
      ? SEND_MESSAGES.sending
      : state.step === 4
        ? "Enviar solicitud"
        : "Continuar";
    nextButton.disabled = state.sending;
    backButton.disabled = state.sending;

    if (state.step === 4 && !state.done) {
      ensureTurnstile();
    }

    notchStep.textContent = `${state.step}/4`;
    updateSummary();
  }

  function scrollSectionIntoView() {
    section.scrollIntoView({
      behavior: reduceMotion() ? "auto" : "smooth",
      block: "start",
    });
  }

  function open({ service, postalCode, coverage, settlementTypeCode, settlementSlug } = {}) {
    state.started = true;
    state.done = false;
    state.errors = {};
    state.tried = false;
    state.sending = false;
    state.sendSeq += 1;
    if (state.sendController) state.sendController.abort();
    state.sendController = null;
    resetTurnstile();
    clearSendError();
    if (service && SERVICE_LABELS[service]) {
      state.service = service;
      state.firstStep = 2;
      state.step = 2;
      syncServiceButtons();
    } else {
      state.firstStep = 1;
      state.step = 1;
    }

    if (coverage || postalCode) {
      resetCoverageState();
      applyCoberturaPrefill({ postalCode, coverage, settlementTypeCode, settlementSlug });
      if (!service && state.service) {
        state.step = 2;
        state.firstStep = 1;
      }
    }

    startBlock.hidden = true;
    assistant.hidden = false;
    document.documentElement.classList.add("sm-booking-flow");
    clearAllErrors();
    render();
    focusStepHeading();
    scrollSectionIntoView();
  }

  function dispatchSubmit() {
    const digits = phoneInput.value.replace(/\D/g, "");
    const payload = {
      service: state.service,
      postal_code: getFieldValue("postal_code").trim(),
      state_municipality: getFieldValue("state_municipality").trim(),
      colony: getFieldValue("colony").trim(),
      street: getFieldValue("street").trim(),
      exterior_number: getFieldValue("exterior_number").trim(),
      interior_number: getFieldValue("interior_number").trim(),
      references: getFieldValue("references").trim(),
      brand: state.brand,
      brand_other: state.brand === "Otra" ? getFieldValue("brand_other").trim() : "",
      issue: getFieldValue("issue").trim(),
      preferred_time: getFieldValue("preferred_time"),
      name: getFieldValue("name").trim(),
      phone_country: state.phoneCountry,
      phone_national_digits: digits,
      phone_e164: toE164(state.phoneCountry, digits),
      email: getFieldValue("email").trim(),
      privacy_accepted: privacyInput.checked,
      website: honeypot ? honeypot.value : "",
      coverage_status:
        state.coverageStatus === "standard_coverage" ||
        state.coverageStatus === "custom_quote" ||
        state.coverageStatus === "unavailable"
          ? state.coverageStatus
          : "",
      settlement_type: state.settlementTypeName,
      zone_key: state.zone ? String(state.zone.key) : "",
      visit_fee: state.zone ? String(state.zone.visit_fee) : "",
      travel_time_minutes: state.zone
        ? String(state.zone.travel_time_approx_minutes)
        : "",
    };
    // Default action: unless a listener prevented the submit, POST the request.
    const event = new CustomEvent("sm:booking-submit", {
      bubbles: true,
      cancelable: true,
      detail: payload,
    });
    if (section.dispatchEvent(event)) {
      sendBooking(payload);
    }
  }

  function ensureTurnstile() {
    if (state.turnstileLoaded) return;
    state.turnstileLoaded = true;

    window[TURNSTILE_READY] = () => {
      if (!turnstileContainer || !window.turnstile) return;
      state.turnstileWidgetId = window.turnstile.render(turnstileContainer, {
        sitekey: turnstileContainer.getAttribute("data-sitekey"),
        language: "es",
        callback: (token) => {
          state.turnstileToken = token;
        },
        "expired-callback": () => {
          state.turnstileToken = "";
        },
        "error-callback": () => {
          state.turnstileToken = "";
        },
      });
    };

    if (document.querySelector("script[data-sm-turnstile]")) return;
    const script = document.createElement("script");
    script.src = TURNSTILE_API_URL;
    script.async = true;
    script.defer = true;
    script.setAttribute("data-sm-turnstile", "");
    script.addEventListener("error", () => {
      script.remove();
      state.turnstileLoaded = false;
    });
    document.head.appendChild(script);
  }

  function resetTurnstile() {
    state.turnstileToken = "";
    if (window.turnstile && state.turnstileWidgetId != null) {
      try {
        window.turnstile.reset(state.turnstileWidgetId);
      } catch {
        // ignore: the widget may not be rendered yet
      }
    }
  }

  function showSendError(message) {
    if (!sendError || !sendErrorText) return;
    sendErrorText.textContent = message;
    sendError.hidden = false;
  }

  function clearSendError() {
    if (!sendError) return;
    sendError.hidden = true;
    if (sendErrorText) sendErrorText.textContent = "";
  }

  async function sendBooking(payload) {
    if (state.sending) return;

    ensureTurnstile();

    const token = state.turnstileToken;
    if (!token || !window.turnstile) {
      showSendError(SEND_MESSAGES.failed);
      resetTurnstile();
      return;
    }

    const payloadJson = JSON.stringify(payload);
    if (state.lastPayloadJson !== payloadJson) {
      state.submissionId = crypto.randomUUID();
      state.lastPayloadJson = payloadJson;
    }

    const body = {
      ...payload,
      turnstile_token: token,
      submission_id: state.submissionId,
    };

    state.sending = true;
    clearSendError();
    render();

    const controller = new AbortController();
    state.sendController = controller;
    const seq = ++state.sendSeq;
    const timeout = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      if (seq !== state.sendSeq) return; // reopened while in flight

      if (response.status === 201) {
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        const folio = data && typeof data.folio === "string" ? data.folio : "";
        if (data && data.status === "received" && FOLIO_RE.test(folio)) {
          state.sending = false;
          state.turnstileToken = "";
          state.submissionId = "";
          state.lastPayloadJson = "";
          section.dispatchEvent(
            new CustomEvent("sm:booking-confirmed", {
              bubbles: true,
              detail: { folio, name: payload.name, email: payload.email },
            })
          );
          return;
        }
        // Invalid 201 body: fall through to the failed message.
      }

      state.sending = false;
      showSendError(
        response.status === 429 ? SEND_MESSAGES.rateLimited : SEND_MESSAGES.failed
      );
      resetTurnstile();
      render();
    } catch {
      clearTimeout(timeout);
      if (seq !== state.sendSeq) return;
      state.sending = false;
      showSendError(SEND_MESSAGES.failed);
      resetTurnstile();
      render();
    }
  }

  function openSheet() {
    state.sheetOpen = true;
    notch.setAttribute("aria-expanded", "true");
    sheet.classList.add("is-open");
    const replegar = sheet.querySelector('[aria-label="Replegar"]');
    if (replegar) replegar.focus();
  }

  function closeSheet() {
    state.sheetOpen = false;
    notch.setAttribute("aria-expanded", "false");
    sheet.classList.remove("is-open");
    notch.focus();
  }

  function setup() {
    populateCountrySelect();
    updateCountryDisplay();
    phoneInput.placeholder = phonePlaceholder(state.phoneCountry);

    // Clone the desktop summary rows into the mobile sheet so the two stay
    // identical (no hand-duplication).
    const desktopList = section.querySelector(
      "[data-sm-booking-summary] .sm-booking-summary__list"
    );
    if (desktopList && sheetSummary) {
      sheetSummary.appendChild(desktopList.cloneNode(true));
    }

    // Step headings are focus targets.
    section
      .querySelectorAll(".sm-booking-step__title")
      .forEach((el) => el.setAttribute("tabindex", "-1"));

    // Un-hide the start CTA (progressive enhancement).
    openButton.hidden = false;
    openButton.addEventListener("click", () => open());

    // Servicios cards preselect the service and open on step 2.
    document.querySelectorAll("[data-sm-service]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        open({ service: link.getAttribute("data-sm-service") });
      });
    });

    // Cobertura (AG-02) and any other source open via this event.
    section.addEventListener("sm:booking-open", (event) => {
      open(event.detail || {});
    });

    // Service selection.
    section.querySelectorAll("[data-sm-booking-service]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.service = btn.getAttribute("data-sm-booking-service");
        syncServiceButtons();
        setFieldError("service", "");
        updateSummary();
      });
    });

    // Brand selection.
    section.querySelectorAll("[data-sm-booking-brand]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.brand = btn.getAttribute("data-sm-booking-brand");
        syncBrandButtons();
        setFieldError("brand", "");
        setFieldError("brand_other", "");
        brandOtherWrap.hidden = state.brand !== "Otra";
        if (state.brand === "Otra") brandOtherInput.focus();
        updateSummary();
      });
    });

    // Text fields: blur validation + live re-validation once errored.
    const textFields = [
      "postal_code",
      "state_municipality",
      "colony",
      "street",
      "exterior_number",
      "interior_number",
      "references",
      "brand_other",
      "issue",
      "name",
      "email",
    ];
    textFields.forEach((field) => {
      const input = inputFor(field);
      if (!input) return;
      input.addEventListener("blur", () => {
        setFieldError(
          field,
          validateField(field, getFieldValue(field), {
            brand: state.brand,
            phone_country: state.phoneCountry,
          })
        );
        renderSummaryError();
      });
      input.addEventListener("input", () => {
        if (state.errors[field]) {
          setFieldError(
            field,
            validateField(field, getFieldValue(field), {
              brand: state.brand,
              phone_country: state.phoneCountry,
            })
          );
          renderSummaryError();
        }
        updateSummary();
      });
    });

    // CP: look up coverage when the field reaches 5 digits (AG-02).
    cpInput.addEventListener("input", () => {
      const digits = cpInput.value.replace(/\D/g, "").slice(0, 5);
      if (cpInput.value !== digits) cpInput.value = digits;
      if (digits === state.lastCp) {
        updateSummary();
        return;
      }
      state.lastCp = digits;
      ++state.requestSeq;
      if (state.requestController) state.requestController.abort();
      state.requestController = null;
      resetCoverageState();
      if (digits.length === 5) {
        lookupCoverage(digits);
      } else {
        renderCoverage();
        updateSummary();
      }
    });

    // Colony select (list mode) writes the settlement name into the colony input.
    colonySelect.addEventListener("change", () => {
      const value = colonySelect.value;
      const option = value ? flatColonyOptions().find((o) => o.value === value) : null;
      applyColonyOption(option || null);
      setFieldError("colony", "");
      updateSummary();
    });

    colonySelect.addEventListener("blur", () => {
      setFieldError("colony", validateField("colony", getFieldValue("colony")));
      renderSummaryError();
    });

    // Phone: format while typing, validate on blur.
    phoneInput.addEventListener("input", () => {
      phoneInput.value = formatPhone(
        stripDialPrefix(phoneInput.value, state.phoneCountry),
        state.phoneCountry
      );
      if (state.errors.phone) {
        setFieldError(
          "phone",
          validateField("phone", phoneInput.value, {
            phone_country: state.phoneCountry,
          })
        );
        renderSummaryError();
      }
      updateSummary();
    });
    phoneInput.addEventListener("blur", () => {
      setFieldError(
        "phone",
        validateField("phone", phoneInput.value, {
          phone_country: state.phoneCountry,
        })
      );
      renderSummaryError();
    });

    // Country change re-formats already-typed digits.
    countrySelect.addEventListener("change", () => {
      state.phoneCountry = countrySelect.value;
      updateCountryDisplay();
      phoneInput.value = formatPhone(phoneInput.value, state.phoneCountry);
      phoneInput.placeholder = phonePlaceholder(state.phoneCountry);
      setFieldError("phone", "");
      updateSummary();
    });

    // Privacy checkbox.
    privacyInput.addEventListener("change", () => {
      setFieldError(
        "privacy_accepted",
        validateField("privacy_accepted", privacyInput.checked)
      );
      renderSummaryError();
    });

    // Schedule / summary refresh on any change.
    const schedule = inputFor("preferred_time");
    if (schedule) schedule.addEventListener("change", updateSummary);

    // Footer navigation.
    backButton.addEventListener("click", () => {
      if (state.step <= state.firstStep) return;
      state.step -= 1;
      clearAllErrors();
      clearSendError();
      render();
      focusStepHeading();
    });

    nextButton.addEventListener("click", () => {
      const valid = validateStep(state.step);
      if (!valid) {
        state.tried = true;
        renderSummaryError();
        focusFirstInvalid(state.step);
        return;
      }
      if (state.step === 4) {
        dispatchSubmit();
        return;
      }
      state.step += 1;
      clearAllErrors();
      render();
      focusStepHeading();
    });

    // Mobile notch / sheet.
    notch.addEventListener("click", openSheet);
    sheet
      .querySelectorAll("[data-sm-booking-sheet-close]")
      .forEach((btn) => btn.addEventListener("click", closeSheet));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && state.sheetOpen) closeSheet();
    });

    // Confirmation (driven by an external sm:booking-confirmed event).
    section.addEventListener("sm:booking-confirmed", (event) => {
      const detail = event.detail || {};
      const firstName = String(detail.name || "").trim().split(/\s+/)[0] || "Hola";
      confirmationTitle.textContent = `${firstName}, tu folio es ${detail.folio}`;
      confirmationText.textContent = `Te enviamos el resumen a ${detail.email || "tu correo"}. Revisaremos tu solicitud y confirmaremos disponibilidad, tarifa y horario antes de agendar. Esto aún no es una cita confirmada.`;
      state.done = true;
      state.sheetOpen = false;
      notch.setAttribute("aria-expanded", "false");
      sheet.classList.remove("is-open");
      document.documentElement.classList.remove("sm-booking-flow");
      render();
    });

    // Cobertura (AG-02): remember the last result and open from its CTA.
    document.addEventListener("sm:coverage-found", (event) => {
      const coverage = event.detail && event.detail.coverage;
      if (!coverage || coverage.status !== "standard_coverage") return;
      state.pendingCobertura = {
        postalCode: coverage.postal_code,
        coverage,
        settlementTypeCode: "",
        settlementSlug: "",
      };
    });

    document.addEventListener("sm:coverage-selected", (event) => {
      const detail = event.detail || {};
      if (!detail.coverage) return;
      state.pendingCobertura = {
        postalCode: detail.postal_code,
        coverage: detail.coverage,
        settlementTypeCode: detail.settlement_type
          ? detail.settlement_type.code
          : "",
        settlementSlug: detail.settlement ? detail.settlement.slug : "",
      };
    });

    document.addEventListener("sm:coverage-custom-quote", (event) => {
      const detail = event.detail || {};
      state.pendingCobertura = {
        postalCode: detail.postal_code || "",
        coverage: detail.response || null,
        settlementTypeCode: "",
        settlementSlug: "",
      };
    });

    document.addEventListener("click", (event) => {
      const link =
        event.target && event.target.closest
          ? event.target.closest('.sm-zone-result a[href="#agendar-diagnostico"]')
          : null;
      if (!link) return;
      event.preventDefault();
      if (state.pendingCobertura) open(state.pendingCobertura);
    });

    renderCoverage();
    render();
  }

  setup();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeBooking);
} else {
  initializeBooking();
}
