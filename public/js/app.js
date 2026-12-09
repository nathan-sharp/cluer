"use strict";

let activeToastTimer = null;

/**
 * Checks whether an anchor element is marked as a placeholder link.
 * @param {unknown} element
 * @returns {boolean}
 */
export function isPlaceholderLink(element) {
  if (!element || typeof element !== "object") {
    return false;
  }
  const dataset = element.dataset;
  return Boolean(dataset && dataset.placeholder === "true");
}

/**
 * Formats an unambiguous status notice for placeholder social links.
 * @param {string} platformName
 * @returns {string}
 */
export function formatPlaceholderNotice(platformName) {
  const safeName =
    typeof platformName === "string" && platformName.trim().length > 0
      ? platformName.trim()
      : "this platform";
  return `Placeholder link for ${safeName}. Update the URL in public/index.html.`;
}

/**
 * Displays a temporary accessible status message in the toast element.
 * @param {HTMLElement | null} toastEl
 * @param {string} message
 * @param {number} [durationMs=4000]
 * @returns {boolean}
 */
export function showStatusMessage(toastEl, message, durationMs = 4000) {
  if (!toastEl || typeof message !== "string" || message.length === 0) {
    return false;
  }
  if (activeToastTimer !== null) {
    clearTimeout(activeToastTimer);
    activeToastTimer = null;
  }

  toastEl.textContent = message;
  toastEl.hidden = false;

  const boundedDuration = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 4000;
  activeToastTimer = setTimeout(() => {
    toastEl.hidden = true;
    toastEl.textContent = "";
    activeToastTimer = null;
  }, boundedDuration);

  return true;
}

/**
 * Binds interactive handlers for placeholder links.
 * @param {Document} doc
 */
export function initApp(doc) {
  if (!doc) {
    return;
  }

  const toastEl = doc.getElementById("status-toast");
  const placeholderLinks = doc.querySelectorAll('a[data-placeholder="true"]');

  for (const link of placeholderLinks) {
    link.addEventListener("click", (event) => {
      if (!isPlaceholderLink(link)) {
        return;
      }
      event.preventDefault();
      const platform = link.dataset ? link.dataset.platform : "";
      showStatusMessage(toastEl, formatPlaceholderNotice(platform));
    });
  }
}

if (typeof document !== "undefined") {
  initApp(document);
}
