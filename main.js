"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  buildHeatmapBuckets: () => buildHeatmapBuckets,
  computeConsistencyRate: () => computeConsistencyRate,
  computeStreaks: () => computeStreaks,
  default: () => HabitStreakHeatmapBasePlugin,
  formatCellAriaLabel: () => formatCellAriaLabel,
  formatMarkdownScorecard: () => formatMarkdownScorecard,
  parseValidIsoDate: () => parseValidIsoDate
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/core.ts
var MS_PER_DAY = 864e5;
var ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
function parseValidIsoDate(raw) {
  const trimmed = String(raw || "").trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;
  const year = Number.parseInt(match[1] ?? "", 10);
  const month = Number.parseInt(match[2] ?? "", 10);
  const day = Number.parseInt(match[3] ?? "", 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() + 1 !== month || dt.getUTCDate() !== day) {
    return null;
  }
  return Math.floor(ms / MS_PER_DAY);
}
function epochDayToIso(epochDay) {
  const dt = new Date(Math.trunc(epochDay) * MS_PER_DAY);
  const y = String(dt.getUTCFullYear()).padStart(4, "0");
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function computeStreaks(completedDates, referenceDate) {
  if (!Array.isArray(completedDates) || completedDates.length === 0) {
    return { current: 0, longest: 0, totalDays: 0 };
  }
  const validDays = Array.from(
    new Set(
      completedDates.map((d) => parseValidIsoDate(d)).filter((day) => day !== null)
    )
  ).sort((a, b) => a - b);
  if (validDays.length === 0) return { current: 0, longest: 0, totalDays: 0 };
  let longest = 1;
  let cur = 1;
  for (let i = 1; i < validDays.length; i++) {
    if (validDays[i] - validDays[i - 1] === 1) {
      cur += 1;
      if (cur > longest) longest = cur;
    } else {
      cur = 1;
    }
  }
  let current = cur;
  if (referenceDate) {
    const refDay = parseValidIsoDate(referenceDate);
    const lastDay = validDays[validDays.length - 1];
    if (refDay !== null && refDay - lastDay > 1) {
      current = 0;
    }
  }
  return { current, longest, totalDays: validDays.length };
}
function computeConsistencyRate(completedDates, windowDays, referenceDate) {
  const refDay = parseValidIsoDate(referenceDate);
  const safeWindow = Number.isFinite(windowDays) ? windowDays : 1;
  const span = Math.max(1, Math.trunc(safeWindow));
  if (refDay === null || !Array.isArray(completedDates) || completedDates.length === 0) {
    return 0;
  }
  const startDay = refDay - span + 1;
  const uniqueInWindow = /* @__PURE__ */ new Set();
  for (const raw of completedDates) {
    const day = parseValidIsoDate(raw);
    if (day !== null && day >= startDay && day <= refDay) {
      uniqueInWindow.add(day);
    }
  }
  return Math.round(uniqueInWindow.size / span * 100);
}
function buildHeatmapBuckets(completedDates, days, referenceDate) {
  const refDay = parseValidIsoDate(referenceDate);
  const safeDays = Number.isFinite(days) ? days : 1;
  const span = Math.max(1, Math.min(366, Math.trunc(safeDays)));
  if (refDay === null) return [];
  const counts = /* @__PURE__ */ new Map();
  if (Array.isArray(completedDates)) {
    for (const raw of completedDates) {
      const day = parseValidIsoDate(raw);
      if (day !== null) {
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }
  }
  const cells = [];
  const startDay = refDay - span + 1;
  for (let day = startDay; day <= refDay; day++) {
    const count = counts.get(day) ?? 0;
    const level = count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;
    cells.push({ date: epochDayToIso(day), count, level });
  }
  return cells;
}
function formatCellAriaLabel(cell) {
  if (cell.count <= 0) {
    return `${cell.date}, no daily entries`;
  }
  return `${cell.date}, ${cell.count} daily ${cell.count === 1 ? "entry" : "entries"}`;
}
function formatMarkdownScorecard(summary, rate7, rate30, referenceDate) {
  const safeDate = parseValidIsoDate(referenceDate) !== null ? referenceDate : "unknown";
  return [
    `## Habit Streak Summary (${safeDate})`,
    `- Current streak: ${summary.current} days`,
    `- Longest streak: ${summary.longest} days`,
    `- 7-day consistency: ${rate7}%`,
    `- 30-day consistency: ${rate30}%`,
    `- Total tracked days: ${summary.totalDays}`
  ].join("\n");
}

// src/license/pro-value-card.ts
var TIER2_CUTOFF_MS = Date.parse("2026-12-04T00:00:00Z");
var PRO_VALUE_HEADLINE = "One $29 payment unlocks lifetime Pro across 278+ NoteMods plugins";
var PRO_VALUE_CTA_TEXT = "Unlock lifetime Pro ($29 once)";
var PRO_MONTHLY_CTA_TEXT = "Or $9/mo (cancel anytime)";
var PRO_VALUE_PRICE_LOCK = "Current price is $29 once (next tier $49, final $79) or $9/mo (cancel anytime).";
var PRO_SPONSOR_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565&frequency=one-time";
var PRO_MONTHLY_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564&frequency=recurring";
var PRO_BRAT_CTA_TEXT = "Install 133+ Bases and MCP plugins via BRAT";
var PRO_BRAT_INSTALL_URL = "https://notemods.com/install-now/";
var PRO_TOOLS_URL = "https://notemods.com/tools/";
var PRO_STARTER_VAULT_URL = "https://notemods.com/starter-vault/";
var PRO_GO_BASE_URL = "https://notemods.com/pro/go";
function proValueCardUrl(pluginId, surface = "settings") {
  const p = pluginId.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 60) || "site";
  const s = surface.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 32) || "settings";
  return `${PRO_GO_BASE_URL}?p=${p}&s=${s}`;
}
function renderProValueCard(containerEl, options) {
  const card = containerEl.createDiv({
    cls: "pf-pro-value-card",
    attr: { role: "region", "aria-label": "NoteMods Pro options" }
  });
  card.createEl("p", { text: PRO_VALUE_HEADLINE, cls: "pf-pro-value-card-headline" });
  if (options.proFeatures && options.proFeatures.length > 0) {
    const ul = card.createEl("ul", { cls: "pf-pro-value-card-features" });
    for (const feat of options.proFeatures) {
      ul.createEl("li", { text: feat });
    }
  }
  card.createEl("p", { text: PRO_VALUE_PRICE_LOCK, cls: "pf-pro-value-card-price-lock" });
  const actions = card.createDiv({ cls: "pf-pro-value-card-actions" });
  actions.createEl("a", {
    text: PRO_VALUE_CTA_TEXT,
    cls: "pf-pro-value-card-cta-primary",
    href: PRO_SPONSOR_CHECKOUT_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  actions.createEl("a", {
    text: PRO_MONTHLY_CTA_TEXT,
    cls: "pf-pro-value-card-cta-secondary",
    href: PRO_MONTHLY_CHECKOUT_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  actions.createEl("a", {
    text: "Compare all 278+ Pro plugins",
    cls: "pf-pro-value-card-cta",
    href: proValueCardUrl(options.pluginId, options.surface ?? "settings"),
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  card.createEl("p", {
    text: "Activate instantly with GitHub sign-in below after sponsoring. No license keys to copy.",
    cls: "pf-pro-value-card-activate"
  });
  card.createEl("a", {
    text: PRO_BRAT_CTA_TEXT,
    cls: "pf-pro-value-card-brat",
    href: PRO_BRAT_INSTALL_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  return card;
}

// src/main.ts
function todayIsoLocal() {
  const now = /* @__PURE__ */ new Date();
  const y = String(now.getFullYear()).padStart(4, "0");
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
var HabitStreakHeatmapBasePlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.activeModal = null;
    this.statusBarEl = null;
  }
  async onload() {
    this.addCommand({
      id: "open-habit-streak-heatmap-base",
      name: "Open Habit Streak Heatmap Base",
      callback: () => {
        this.openHeatmapModal();
      }
    });
    this.addCommand({
      id: "habit-streak-quick-summary",
      name: "Show quick habit streak summary",
      callback: () => {
        this.showQuickSummaryNotice();
      }
    });
    this.statusBarEl = this.addStatusBarItem();
    this.statusBarEl.addClass("hshb-status-btn");
    this.statusBarEl.setText("Habit Heatmap");
    this.statusBarEl.setAttr("role", "button");
    this.statusBarEl.setAttr("tabindex", "0");
    this.statusBarEl.setAttr("aria-label", "Open Habit Streak Heatmap");
    this.registerDomEvent(this.statusBarEl, "click", () => {
      this.openHeatmapModal();
    });
    this.registerDomEvent(this.statusBarEl, "keydown", (evt) => {
      if (evt.key === "Enter" || evt.key === " ") {
        evt.preventDefault();
        this.openHeatmapModal();
      }
    });
    this.addSettingTab(new SettingsTab(this.app, this));
  }
  onunload() {
    if (this.activeModal) {
      this.activeModal.close();
      this.activeModal = null;
    }
    if (this.statusBarEl) {
      this.statusBarEl.remove();
      this.statusBarEl = null;
    }
  }
  collectDailyFiles() {
    const dates = [];
    const byDate = /* @__PURE__ */ new Map();
    try {
      const files = this.app.vault.getMarkdownFiles() ?? [];
      for (const file of files) {
        if (file && typeof file.basename === "string" && parseValidIsoDate(file.basename) !== null) {
          dates.push(file.basename);
          if (!byDate.has(file.basename)) {
            byDate.set(file.basename, file);
          }
        }
      }
    } catch {
      return { dates: [], byDate };
    }
    return { dates, byDate };
  }
  showQuickSummaryNotice() {
    const { dates } = this.collectDailyFiles();
    if (dates.length === 0) {
      new import_obsidian.Notice("No YYYY-MM-DD daily notes found in this vault yet.");
      return;
    }
    const today = todayIsoLocal();
    const streaks = computeStreaks(dates, today);
    const rate30 = computeConsistencyRate(dates, 30, today);
    new import_obsidian.Notice(`Streak ${streaks.current}d | Longest ${streaks.longest}d | 30d consistency ${rate30}%`);
  }
  openHeatmapModal() {
    if (this.activeModal) {
      this.activeModal.close();
    }
    const modal = new HabitHeatmapModal(this.app, this, () => {
      if (this.activeModal === modal) {
        this.activeModal = null;
      }
    });
    this.activeModal = modal;
    modal.open();
  }
};
var HabitHeatmapModal = class extends import_obsidian.Modal {
  constructor(app, plugin, onCloseCleanup) {
    super(app);
    this.windowDays = 90;
    this.plugin = plugin;
    this.onCloseCleanup = onCloseCleanup;
  }
  onOpen() {
    this.render();
  }
  render() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("hshb-modal");
    contentEl.createEl("h2", { text: "Habit Streak Heatmap Base" });
    const statusEl = contentEl.createDiv({
      cls: "hshb-status-live",
      attr: { role: "status", "aria-live": "polite" }
    });
    const { dates, byDate } = this.plugin.collectDailyFiles();
    const today = todayIsoLocal();
    const summary = computeStreaks(dates, today);
    const rate7 = computeConsistencyRate(dates, 7, today);
    const rate30 = computeConsistencyRate(dates, 30, today);
    if (dates.length === 0) {
      statusEl.setText("No YYYY-MM-DD daily notes found yet. Create a daily note like 2026-12-06.md to begin.");
      return;
    }
    const statsEl = contentEl.createDiv({
      cls: "hshb-stats",
      attr: { role: "region", "aria-label": "Habit streak summary" }
    });
    statsEl.createDiv({ cls: "hshb-stat", text: `Current ${summary.current}d` });
    statsEl.createDiv({ cls: "hshb-stat", text: `Longest ${summary.longest}d` });
    statsEl.createDiv({ cls: "hshb-stat", text: `7d ${rate7}%` });
    statsEl.createDiv({ cls: "hshb-stat", text: `30d ${rate30}%` });
    statsEl.createDiv({ cls: "hshb-stat", text: `Total ${summary.totalDays}d` });
    const toolbar = contentEl.createDiv({
      cls: "hshb-toolbar",
      attr: { role: "group", "aria-label": "Heatmap range selector" }
    });
    const windows = [30, 90, 365];
    for (const days of windows) {
      const btn = toolbar.createEl("button", {
        text: `${days} days`,
        cls: this.windowDays === days ? "mod-cta hshb-btn" : "hshb-btn",
        attr: {
          type: "button",
          "aria-pressed": String(this.windowDays === days),
          "aria-label": `Show last ${days} days`
        }
      });
      btn.addEventListener("click", () => {
        this.windowDays = days;
        this.render();
      });
    }
    const copyBtn = toolbar.createEl("button", {
      text: "Copy Markdown summary",
      cls: "hshb-btn",
      attr: { type: "button", "aria-label": "Copy habit streak summary as Markdown" }
    });
    copyBtn.addEventListener("click", async () => {
      const md = formatMarkdownScorecard(summary, rate7, rate30, today);
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(md);
          statusEl.setText("Copied Markdown habit summary to clipboard.");
          new import_obsidian.Notice("Copied habit streak summary.");
        } else {
          statusEl.setText("Clipboard API unavailable in this environment.");
        }
      } catch {
        statusEl.setText("Unable to copy summary to clipboard.");
      }
    });
    const cells = buildHeatmapBuckets(dates, this.windowDays, today);
    statusEl.setText(
      `Showing ${cells.length} days ending ${today}. Use arrow keys to inspect days or press Enter to open a daily note.`
    );
    const grid = contentEl.createDiv({
      cls: "hshb-grid",
      attr: { role: "grid", "aria-label": `Habit streak heatmap for last ${this.windowDays} days` }
    });
    const cellButtons = [];
    cells.forEach((cell, idx) => {
      const label = formatCellAriaLabel(cell);
      const cellBtn = grid.createEl("button", {
        cls: "hshb-cell",
        attr: {
          type: "button",
          role: "gridcell",
          tabindex: idx === cells.length - 1 ? "0" : "-1",
          "data-level": String(cell.level),
          "aria-label": label,
          title: label
        }
      });
      cellButtons.push(cellBtn);
      cellBtn.addEventListener("focus", () => {
        statusEl.setText(label);
      });
      cellBtn.addEventListener("click", async () => {
        const targetFile = byDate.get(cell.date);
        if (targetFile) {
          try {
            const leaf = this.app.workspace.getLeaf(false);
            await leaf.openFile(targetFile);
            this.close();
          } catch {
            statusEl.setText(`Could not open daily note for ${cell.date}.`);
          }
        } else {
          statusEl.setText(`${label} (no daily note file to open).`);
        }
      });
      cellBtn.addEventListener("keydown", (evt) => {
        let nextIdx = -1;
        if (evt.key === "ArrowRight") nextIdx = Math.min(cellButtons.length - 1, idx + 1);
        else if (evt.key === "ArrowLeft") nextIdx = Math.max(0, idx - 1);
        else if (evt.key === "ArrowDown") nextIdx = Math.min(cellButtons.length - 1, idx + 7);
        else if (evt.key === "ArrowUp") nextIdx = Math.max(0, idx - 7);
        else if (evt.key === "Home") nextIdx = 0;
        else if (evt.key === "End") nextIdx = cellButtons.length - 1;
        if (nextIdx >= 0 && nextIdx !== idx) {
          evt.preventDefault();
          cellBtn.setAttr("tabindex", "-1");
          const nextBtn = cellButtons[nextIdx];
          if (nextBtn) {
            nextBtn.setAttr("tabindex", "0");
            nextBtn.focus();
          }
        }
      });
    });
  }
  onClose() {
    this.contentEl.empty();
    this.onCloseCleanup();
  }
};
var SettingsTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Habit Streak Heatmap Base" });
    const quickSection = containerEl.createDiv({
      cls: "hshb-settings-actions",
      attr: { role: "region", "aria-label": "Habit heatmap actions" }
    });
    const openBtn = quickSection.createEl("button", {
      text: "Open habit heatmap",
      cls: "mod-cta hshb-btn",
      attr: { type: "button", "aria-label": "Open Habit Streak Heatmap modal" }
    });
    openBtn.addEventListener("click", () => {
      this.plugin.openHeatmapModal();
    });
    renderProValueCard(containerEl, {
      pluginId: "habit-streak-heatmap-base",
      surface: "settings",
      proFeatures: [
        "Track unlimited habits across multiple .base views",
        "Compute longest streak, current streak, and 30-day completion rate",
        "Export clean Markdown habit scorecards into weekly review notes"
      ]
    });
    const links = containerEl.createDiv({ cls: "pf-notemods-links" });
    links.createEl("a", {
      text: "Free Obsidian web tools",
      href: PRO_TOOLS_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
    links.createEl("span", { text: " | " });
    links.createEl("a", {
      text: "Starter vaults",
      href: PRO_STARTER_VAULT_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
    links.createEl("span", { text: " | " });
    links.createEl("a", {
      text: "Monthly option ($9/mo, cancel anytime)",
      href: PRO_MONTHLY_CHECKOUT_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
  }
};
