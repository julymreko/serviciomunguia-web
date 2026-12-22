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
  };

  const reduceMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const inputFor = (field) => section.querySelector(`[name="${field}"]`);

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
    const input = field === "phone" ? phoneInput : inputFor(field);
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
    nextButton.textContent = state.step === 4 ? "Enviar solicitud" : "Continuar";

    notchStep.textContent = `${state.step}/4`;
    updateSummary();
  }

  function scrollSectionIntoView() {
    section.scrollIntoView({
      behavior: reduceMotion() ? "auto" : "smooth",
      block: "start",
    });
  }

  function open({ service } = {}) {
    state.started = true;
    state.done = false;
    state.errors = {};
    state.tried = false;
    if (service && SERVICE_LABELS[service]) {
      state.service = service;
      state.firstStep = 2;
      state.step = 2;
      syncServiceButtons();
    } else {
      state.firstStep = 1;
      state.step = 1;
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
    };
    section.dispatchEvent(
      new CustomEvent("sm:booking-submit", {
        bubbles: true,
        cancelable: true,
        detail: payload,
      })
    );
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

    render();
  }

  setup();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeBooking);
} else {
  initializeBooking();
}
