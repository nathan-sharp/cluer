import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  isPlaceholderLink,
  formatPlaceholderNotice,
  showStatusMessage,
  copyCurrentUrl,
  initApp,
} from "../public/js/app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function readWorkspaceFile(relPath) {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

function relativeLuminance(hex) {
  const channels = [1, 3, 5].map((idx) => {
    const val = parseInt(hex.slice(idx, idx + 2), 16) / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fgHex, bgHex) {
  const l1 = Math.max(relativeLuminance(fgHex), relativeLuminance(bgHex));
  const l2 = Math.min(relativeLuminance(fgHex), relativeLuminance(bgHex));
  return (l1 + 0.05) / (l2 + 0.05);
}

describe("Project structure and Cloudflare Workers configuration", () => {
  it("contains all required project and static asset files", () => {
    // Arrange
    const expectedFiles = [
      "wrangler.jsonc",
      "package.json",
      ".gitignore",
      "README.md",
      "public/_headers",
      "public/index.html",
      "public/404.html",
      "public/css/styles.css",
      "public/js/app.js",
      "public/assets/avatar.jpg",
      "public/assets/favicon.png",
    ];

    // Act & Assert
    for (const relPath of expectedFiles) {
      assert.equal(existsSync(path.join(ROOT, relPath)), true, `Missing file: ${relPath}`);
    }
  });

  it("configures wrangler.jsonc with static assets, 404 handling, and observability", () => {
    // Arrange
    const raw = readWorkspaceFile("wrangler.jsonc");

    // Act
    const config = JSON.parse(raw);

    // Assert
    assert.equal(config.name, "cluer");
    assert.equal(config.compatibility_date, "2026-12-09");
    assert.equal(config.assets?.directory, "./public");
    assert.equal(config.assets?.not_found_handling, "404-page");
    assert.equal(config.observability?.enabled, true);
    assert.equal(config.observability?.logs?.enabled, true);
    assert.equal(config.observability?.traces?.enabled, true);
  });

  it("defines strict security headers in public/_headers", () => {
    // Arrange
    const headersFile = readWorkspaceFile("public/_headers");

    // Act
    const requiredHeaders = [
      "Content-Security-Policy:",
      "X-Content-Type-Options: nosniff",
      "X-Frame-Options: DENY",
      "Referrer-Policy: strict-origin-when-cross-origin",
      "Permissions-Policy:",
      "Cache-Control:",
    ];

    // Assert
    for (const directive of requiredHeaders) {
      assert.equal(headersFile.includes(directive), true, `Missing header: ${directive}`);
    }
  });
});

describe("HTML content and CSP compliance", () => {
  it("renders Cluer profile details and all four social links safely", () => {
    // Arrange
    const html = readWorkspaceFile("public/index.html");
    const notFoundHtml = readWorkspaceFile("public/404.html");

    // Act
    const targetBlankMatches = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)];

    // Assert
    assert.equal(html.includes("<h1 class=\"profile-name\">Cluer</h1>"), true);
    assert.equal(html.includes("Collie"), true);
    assert.equal(html.includes("he/him"), true);
    assert.equal(html.includes("IT"), true);
    assert.equal(html.includes("banner-frame"), false);
    assert.equal(html.includes("banner.svg"), false);
    assert.equal(html.includes("/assets/avatar.jpg"), true);
    assert.equal(html.includes("/assets/favicon.png"), true);
    assert.equal(notFoundHtml.includes("/assets/favicon.png"), true);

    for (const platform of ["Bluesky", "Twitter", "Instagram", "YouTube"]) {
      assert.equal(html.includes(platform), true, `Missing link platform: ${platform}`);
    }

    assert.equal(targetBlankMatches.length, 4);
    for (const match of targetBlankMatches) {
      assert.equal(
        match[0].includes('rel="noopener noreferrer"'),
        true,
        `Missing rel="noopener noreferrer" on anchor: ${match[0]}`
      );
    }
  });

  it("avoids inline scripts, inline styles, and inline event handlers", () => {
    // Arrange
    const indexHtml = readWorkspaceFile("public/index.html");
    const notFoundHtml = readWorkspaceFile("public/404.html");

    // Act
    const combined = `${indexHtml}\n${notFoundHtml}`;
    const inlineScriptMatch = combined.match(/<script(?![^>]*\bsrc=)[^>]*>/i);
    const inlineStyleTagMatch = combined.match(/<style\b/i);
    const inlineStyleAttrMatch = combined.match(/\sstyle=/i);
    const inlineHandlerMatch = combined.match(/\son[a-z]+=/i);

    // Assert
    assert.equal(inlineScriptMatch, null);
    assert.equal(inlineStyleTagMatch, null);
    assert.equal(inlineStyleAttrMatch, null);
    assert.equal(inlineHandlerMatch, null);
  });
});

describe("CSS palette and WCAG 2.1 AA contrast compliance", () => {
  it("includes all eight requested palette hex colors", () => {
    // Arrange
    const css = readWorkspaceFile("public/css/styles.css").toLowerCase();
    const expectedHex = [
      "#232436",
      "#48495d",
      "#bdbac3",
      "#e8cdaf",
      "#c38d69",
      "#794635",
      "#a6c4dc",
      "#a56f68",
    ];

    // Act & Assert
    for (const hex of expectedHex) {
      assert.equal(css.includes(hex), true, `Missing color token: ${hex}`);
    }
  });

  it("maintains >= 4.5:1 contrast for all text/background pairings", () => {
    // Arrange
    const pairings = [
      { fg: "#E8CDAF", bg: "#232436" },
      { fg: "#BDBAC3", bg: "#232436" },
      { fg: "#A6C4DC", bg: "#232436" },
      { fg: "#C38D69", bg: "#232436" },
      { fg: "#E8CDAF", bg: "#48495d" },
      { fg: "#BDBAC3", bg: "#48495d" },
      { fg: "#A6C4DC", bg: "#48495d" },
      { fg: "#E8CDAF", bg: "#794635" },
    ];

    // Act & Assert
    for (const pair of pairings) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      assert.equal(
        ratio >= 4.5,
        true,
        `Contrast ratio ${ratio.toFixed(2)} for ${pair.fg} on ${pair.bg} is below 4.5:1`
      );
    }
  });
});

describe("Client JavaScript behavior (AAA unit tests)", () => {
  it("identifies placeholder links accurately", () => {
    // Arrange
    const placeholderEl = { dataset: { placeholder: "true" } };
    const liveEl = { dataset: { placeholder: "false" } };
    const invalidEl = null;

    // Act
    const r1 = isPlaceholderLink(placeholderEl);
    const r2 = isPlaceholderLink(liveEl);
    const r3 = isPlaceholderLink(invalidEl);

    // Assert
    assert.equal(r1, true);
    assert.equal(r2, false);
    assert.equal(r3, false);
  });

  it("formats deterministic placeholder notices", () => {
    // Arrange
    const platform = "Bluesky";

    // Act
    const notice = formatPlaceholderNotice(platform);
    const fallbackNotice = formatPlaceholderNotice("");

    // Assert
    assert.equal(notice, "Placeholder link for Bluesky. Update the URL in public/index.html.");
    assert.equal(
      fallbackNotice,
      "Placeholder link for this platform. Update the URL in public/index.html."
    );
  });

  it("copies URL when clipboard succeeds and handles errors cleanly", async () => {
    // Arrange
    let copiedValue = "";
    const goodClipboard = {
      async writeText(value) {
        copiedValue = value;
      },
    };
    const failingClipboard = {
      async writeText() {
        throw new Error("Permission denied");
      },
    };

    // Act
    const successResult = await copyCurrentUrl(goodClipboard, "https://cluer.njsharp.workers.dev/");
    const failureResult = await copyCurrentUrl(failingClipboard, "https://cluer.njsharp.workers.dev/");
    const emptyUrlResult = await copyCurrentUrl(goodClipboard, "");

    // Assert
    assert.equal(successResult.ok, true);
    assert.equal(copiedValue, "https://cluer.njsharp.workers.dev/");
    assert.equal(failureResult.ok, false);
    assert.equal(emptyUrlResult.ok, false);
  });

  it("intercepts placeholder link click and updates status toast in DOM", async () => {
    // Arrange
    const listeners = new Map();
    const toastEl = { textContent: "", hidden: true };
    const placeholderLink = {
      dataset: { placeholder: "true", platform: "YouTube" },
      addEventListener(type, fn) {
        listeners.set(`link:${type}`, fn);
      },
    };
    const copyBtn = {
      addEventListener(type, fn) {
        listeners.set(`copy:${type}`, fn);
      },
    };
    const mockDoc = {
      getElementById(id) {
        if (id === "status-toast") return toastEl;
        if (id === "copy-url-btn") return copyBtn;
        return null;
      },
      querySelectorAll() {
        return [placeholderLink];
      },
    };
    const mockWin = {
      location: { href: "https://cluer.njsharp.workers.dev/" },
      navigator: {
        clipboard: {
          async writeText() {},
        },
      },
    };

    let defaultPrevented = false;
    initApp(mockDoc, mockWin);

    // Act
    const clickHandler = listeners.get("link:click");
    clickHandler({
      preventDefault() {
        defaultPrevented = true;
      },
    });
    const copyHandler = listeners.get("copy:click");
    await copyHandler();

    // Assert
    assert.equal(defaultPrevented, true);
    assert.equal(toastEl.hidden, false);
    assert.equal(toastEl.textContent, "Copied Cluer's page URL to clipboard.");

    // Cleanup timer via showStatusMessage with immediate short timeout check
    const shown = showStatusMessage(toastEl, "Done", 10);
    assert.equal(shown, true);
    await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(toastEl.hidden, true);
  });
});
