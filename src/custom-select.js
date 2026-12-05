import { icon } from "./icons.js";

let customSelectCount = 0;
let activeCustomSelect = null;
let installed = false;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderAttributes(attributes = {}, prefix = "data-") {
  return Object.entries(attributes)
    .map(([name, value]) => {
      const attribute = `${prefix}${name}`;
      return value === true
        ? attribute
        : value === false || value == null
          ? ""
          : `${attribute}="${escapeHtml(value)}"`;
    })
    .filter(Boolean)
    .join(" ");
}

function selectedLabel(options, value) {
  for (const option of options) {
    if (Array.isArray(option.options)) {
      const label = selectedLabel(option.options, value);
      if (label) return label;
    } else if (String(option.value) === String(value)) {
      return option.label;
    }
  }
  return "";
}

function renderOptions(options, selectedValue, menuId) {
  return options
    .map((item, index) => {
      if (Array.isArray(item.options)) {
        const groupId = `${menuId}-group-${index}`;
        return `<div class="custom-select-group" role="group" aria-labelledby="${groupId}">
          <span class="custom-select-group-label" id="${groupId}">${escapeHtml(item.label)}</span>
          ${renderOptions(item.options, selectedValue, `${groupId}-option`)}
        </div>`;
      }

      const selected = String(item.value) === String(selectedValue);
      return `<button class="custom-select-option${item.className ? ` ${escapeHtml(item.className)}` : ""}" type="button" role="option" data-custom-select-option data-value="${escapeHtml(item.value)}" data-label="${escapeHtml(item.label)}" aria-selected="${selected}">${escapeHtml(item.label)}</button>`;
    })
    .join("");
}

export function customSelect({
  id = "",
  options,
  value = "",
  ariaLabel,
  className = "",
  triggerClass = "",
  caption = "",
  leadingHtml = "",
  displayHtml = "",
  displayAttributes = {},
  data = {},
  disabled = false,
}) {
  customSelectCount += 1;
  const menuId = id
    ? `${id}-options`
    : `custom-select-options-${customSelectCount}`;
  const initialLabel =
    displayHtml || escapeHtml(selectedLabel(options, value) || "请选择");
  return `<div class="custom-select${className ? ` ${className}` : ""}" data-custom-select>
    <input type="hidden" data-custom-select-input${id ? ` id="${escapeHtml(id)}"` : ""} value="${escapeHtml(value)}" ${renderAttributes(data)} ${disabled ? "disabled" : ""}>
    <button class="custom-select-trigger${triggerClass ? ` ${triggerClass}` : ""}" type="button" data-custom-select-trigger aria-haspopup="listbox" aria-expanded="false" aria-controls="${escapeHtml(menuId)}" aria-label="${escapeHtml(ariaLabel)}" ${disabled ? "disabled" : ""}>
      ${leadingHtml}
      ${caption ? `<span class="custom-select-caption">${escapeHtml(caption)}</span>` : ""}
      <span class="custom-select-value" data-custom-select-value ${renderAttributes(displayAttributes)}>${initialLabel}</span>
      <span class="custom-select-chevron" aria-hidden="true">${icon("down", 14)}</span>
    </button>
    <div class="custom-select-menu" data-custom-select-menu hidden>
      <div class="custom-select-options" id="${escapeHtml(menuId)}" role="listbox" aria-label="${escapeHtml(ariaLabel)}">
        ${renderOptions(options, value, menuId)}
      </div>
    </div>
  </div>`;
}

function inputFor(element) {
  if (element?.matches?.("[data-custom-select-input]")) return element;
  return element?.querySelector?.("[data-custom-select-input]") ?? null;
}

function rootFor(element) {
  if (element?.matches?.("[data-custom-select]")) return element;
  return element?.closest?.("[data-custom-select]") ?? null;
}

export function syncCustomSelect(element) {
  const input = inputFor(element);
  const root = rootFor(input);
  if (!input || !root) return;

  const selectedValue = String(input.value);
  const valueElement = root.querySelector("[data-custom-select-value]");
  let selectedOption = null;
  for (const option of root.querySelectorAll("[data-custom-select-option]")) {
    const isSelected = option.dataset.value === selectedValue;
    option.setAttribute("aria-selected", String(isSelected));
    if (isSelected) selectedOption = option;
  }

  if (valueElement) {
    valueElement.textContent = selectedOption?.dataset.label || "请选择";
  }
  const trigger = root.querySelector("[data-custom-select-trigger]");
  if (trigger) trigger.disabled = input.disabled;
  root.classList.toggle("is-disabled", input.disabled);
  if (input.disabled) closeCustomSelect(root);
}

export function setCustomSelectValue(element, value, { dispatch = false } = {}) {
  const input = inputFor(element);
  if (!input) return;
  input.value = String(value);
  syncCustomSelect(input);
  if (dispatch) {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

export function setCustomSelectOptions(element, options, value = "") {
  const input = inputFor(element);
  const root = rootFor(input);
  if (!input || !root) return;
  const trigger = root.querySelector("[data-custom-select-trigger]");
  const menu = root.querySelector("[data-custom-select-options]") ??
    root.querySelector(".custom-select-options");
  if (!trigger || !menu) return;
  input.value = String(value);
  menu.innerHTML = renderOptions(
    options,
    input.value,
    trigger.getAttribute("aria-controls"),
  );
  syncCustomSelect(input);
}

export function setCustomSelectDisabled(element, disabled) {
  const input = inputFor(element);
  if (!input) return;
  input.disabled = disabled;
  syncCustomSelect(input);
}

function optionsFor(root) {
  return [...root.querySelectorAll("[data-custom-select-option]")];
}

function positionCustomSelect(root) {
  const trigger = root.querySelector("[data-custom-select-trigger]");
  const menu = root.querySelector("[data-custom-select-menu]");
  const options = root.querySelector(".custom-select-options");
  if (!trigger || !menu || !options || menu.hidden) return;

  menu.style.left = "0px";
  menu.style.right = "auto";
  const triggerRect = trigger.getBoundingClientRect();
  const menuRect = menu.getBoundingClientRect();
  let left = 0;
  const rightOverflow = triggerRect.left + menuRect.width - (innerWidth - 12);
  if (rightOverflow > 0) left -= rightOverflow;
  if (triggerRect.left + left < 12) left = 12 - triggerRect.left;
  menu.style.left = `${Math.round(left)}px`;

  const below = innerHeight - triggerRect.bottom - 18;
  const above = triggerRect.top - 18;
  const openAbove =
    below < Math.min(menuRect.height, 220) && above > below;
  root.dataset.placement = openAbove ? "above" : "below";

  const available = openAbove ? above : below;
  const menuChrome = menu.offsetHeight - options.offsetHeight;
  const optionsHeight = Math.max(
    72,
    Math.min(320, window.innerHeight * 0.46, available - menuChrome),
  );
  options.style.setProperty(
    "--custom-select-options-height",
    `${Math.floor(optionsHeight)}px`,
  );
}

function closeCustomSelect(root, { restoreFocus = false } = {}) {
  if (!root) return;
  const trigger = root.querySelector("[data-custom-select-trigger]");
  const menu = root.querySelector("[data-custom-select-menu]");
  if (trigger) trigger.setAttribute("aria-expanded", "false");
  if (menu) menu.hidden = true;
  if (activeCustomSelect === root) activeCustomSelect = null;
  if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
}

function openCustomSelect(root, { focusOption = false } = {}) {
  const trigger = root.querySelector("[data-custom-select-trigger]");
  const menu = root.querySelector("[data-custom-select-menu]");
  if (!trigger || !menu || trigger.disabled) return;
  if (activeCustomSelect && activeCustomSelect !== root) {
    closeCustomSelect(activeCustomSelect);
  }
  trigger.setAttribute("aria-expanded", "true");
  menu.hidden = false;
  activeCustomSelect = root;
  positionCustomSelect(root);
  if (focusOption) {
    const selected = optionsFor(root).find(
      (option) => option.getAttribute("aria-selected") === "true",
    );
    (selected ?? optionsFor(root)[0])?.focus({ preventScroll: true });
  }
}

function chooseOption(root, option) {
  const input = inputFor(root);
  if (!input || input.disabled || !option) return;
  setCustomSelectValue(input, option.dataset.value);
  const trigger = root.querySelector("[data-custom-select-trigger]");
  closeCustomSelect(root);
  trigger?.focus({ preventScroll: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function moveOptionFocus(root, direction) {
  const options = optionsFor(root);
  const index = options.indexOf(document.activeElement);
  const start = index < 0 ? (direction > 0 ? -1 : 0) : index;
  const nextIndex = (start + direction + options.length) % options.length;
  options[nextIndex]?.focus({ preventScroll: true });
}

export function installCustomSelects() {
  if (installed || typeof document === "undefined") return;
  installed = true;

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-custom-select-trigger]");
    if (trigger) {
      event.preventDefault();
      event.stopPropagation();
      const root = rootFor(trigger);
      if (trigger.getAttribute("aria-expanded") === "true") {
        closeCustomSelect(root, { restoreFocus: true });
      } else {
        openCustomSelect(root);
      }
      return;
    }

    const option = event.target.closest("[data-custom-select-option]");
    if (option) {
      event.preventDefault();
      event.stopPropagation();
      chooseOption(rootFor(option), option);
      return;
    }

    if (!event.target.closest("[data-custom-select]")) {
      closeCustomSelect(activeCustomSelect);
    }
  }, true);

  document.addEventListener("keydown", (event) => {
    const root = rootFor(event.target);
    if (!root) return;
    const trigger = root.querySelector("[data-custom-select-trigger]");
    if (event.key === "Escape") {
      event.preventDefault();
      closeCustomSelect(root, { restoreFocus: true });
      return;
    }
    if (event.key === "Tab") {
      closeCustomSelect(root);
      return;
    }
    if (event.target === trigger && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      openCustomSelect(root, { focusOption: true });
      if (event.key === "ArrowUp") moveOptionFocus(root, -1);
      return;
    }
    if (!event.target.matches("[data-custom-select-option]")) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveOptionFocus(root, event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const options = optionsFor(root);
      (event.key === "Home" ? options[0] : options.at(-1))?.focus({
        preventScroll: true,
      });
    }
  }, true);

  window.addEventListener("resize", () => {
    if (activeCustomSelect) positionCustomSelect(activeCustomSelect);
  });
  window.addEventListener("scroll", (event) => {
    if (!activeCustomSelect) return;
    if (
      event.target === document ||
      event.target === window ||
      event.target === document.documentElement ||
      event.target === document.body
    ) {
      positionCustomSelect(activeCustomSelect);
    } else if (!activeCustomSelect.contains(event.target)) {
      closeCustomSelect(activeCustomSelect);
    }
  }, true);
}

installCustomSelects();
