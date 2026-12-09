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
 * Copies the provided URL string using the browser Clipboard API.
 * @param {{ writeText?: (value: string) => Promise<void> } | null | undefined} clipboard
 * @param {string} href
 * @returns {Promise<{ ok: boolean, message: string }>}
 */
export async function copyCurrentUrl(clipboard, href) {
  if (typeof href !== "string" || href.trim().length === 0) {
    return { ok: false, message: "No page URL available to copy." };
  }
  if (!clipboard || typeof clipboard.writeText !== "function") {
    return { ok: false, message: "Clipboard access is unavailable in this browser." };
  }

  try {
    await clipboard.writeText(href);
    return { ok: true, message: "Copied Cluer's page URL to clipboard." };
  } catch {
    return { ok: false, message: "Could not copy the URL. Copy it from the address bar." };
  }
}

/**
 * Binds interactive handlers for placeholder links and URL copying.
 * @param {Document} doc
 * @param {Window} win
 */
export function initApp(doc, win) {
  if (!doc || !win) {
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

  const copyBtn = doc.getElementById("copy-url-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const clipboard = win.navigator ? win.navigator.clipboard : null;
      const href = win.location ? win.location.href : "";
      const result = await copyCurrentUrl(clipboard, href);
      showStatusMessage(toastEl, result.message);
    });
  }
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  initApp(document, window);
}
