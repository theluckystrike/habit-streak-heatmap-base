import { App, Modal, Notice, Plugin, PluginSettingTab, TFile } from 'obsidian';
import {
	buildHeatmapBuckets,
	computeConsistencyRate,
	computeStreaks,
	formatCellAriaLabel,
	formatMarkdownScorecard,
	parseValidIsoDate,
} from './core';
import {
	renderProValueCard,
	PRO_TOOLS_URL,
	PRO_STARTER_VAULT_URL,
	PRO_MONTHLY_CHECKOUT_URL,
} from './license/pro-value-card';
export * from './core';

function todayIsoLocal(): string {
	const now = new Date();
	const y = String(now.getFullYear()).padStart(4, '0');
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export default class HabitStreakHeatmapBasePlugin extends Plugin {
	private activeModal: HabitHeatmapModal | null = null;
	private statusBarEl: HTMLElement | null = null;

	async onload(): Promise<void> {
		this.addCommand({
			id: 'open-habit-streak-heatmap-base',
			name: 'Open Habit Streak Heatmap Base',
			callback: () => {
				this.openHeatmapModal();
			},
		});

		this.addCommand({
			id: 'habit-streak-quick-summary',
			name: 'Show quick habit streak summary',
			callback: () => {
				this.showQuickSummaryNotice();
			},
		});

		this.statusBarEl = this.addStatusBarItem();
		this.statusBarEl.addClass('hshb-status-btn');
		this.statusBarEl.setText('Habit Heatmap');
		this.statusBarEl.setAttr('role', 'button');
		this.statusBarEl.setAttr('tabindex', '0');
		this.statusBarEl.setAttr('aria-label', 'Open Habit Streak Heatmap');
		this.registerDomEvent(this.statusBarEl, 'click', () => {
			this.openHeatmapModal();
		});
		this.registerDomEvent(this.statusBarEl, 'keydown', (evt: KeyboardEvent) => {
			if (evt.key === 'Enter' || evt.key === ' ') {
				evt.preventDefault();
				this.openHeatmapModal();
			}
		});

		this.addSettingTab(new SettingsTab(this.app, this));
	}

	onunload(): void {
		if (this.activeModal) {
			this.activeModal.close();
			this.activeModal = null;
		}
		if (this.statusBarEl) {
			this.statusBarEl.remove();
			this.statusBarEl = null;
		}
	}

	collectDailyFiles(): { dates: string[]; byDate: Map<string, TFile> } {
		const dates: string[] = [];
		const byDate = new Map<string, TFile>();
		try {
			const files = this.app.vault.getMarkdownFiles() ?? [];
			for (const file of files) {
				if (file && typeof file.basename === 'string' && parseValidIsoDate(file.basename) !== null) {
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

	showQuickSummaryNotice(): void {
		const { dates } = this.collectDailyFiles();
		if (dates.length === 0) {
			new Notice('No YYYY-MM-DD daily notes found in this vault yet.');
			return;
		}
		const today = todayIsoLocal();
		const streaks = computeStreaks(dates, today);
		const rate30 = computeConsistencyRate(dates, 30, today);
		new Notice(`Streak ${streaks.current}d | Longest ${streaks.longest}d | 30d consistency ${rate30}%`);
	}

	openHeatmapModal(): void {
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
}

class HabitHeatmapModal extends Modal {
	private plugin: HabitStreakHeatmapBasePlugin;
	private onCloseCleanup: () => void;
	private windowDays: 30 | 90 | 365 = 90;

	constructor(app: App, plugin: HabitStreakHeatmapBasePlugin, onCloseCleanup: () => void) {
		super(app);
		this.plugin = plugin;
		this.onCloseCleanup = onCloseCleanup;
	}

	onOpen(): void {
		this.render();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('hshb-modal');

		contentEl.createEl('h2', { text: 'Habit Streak Heatmap Base' });

		const statusEl = contentEl.createDiv({
			cls: 'hshb-status-live',
			attr: { role: 'status', 'aria-live': 'polite' },
		});

		const { dates, byDate } = this.plugin.collectDailyFiles();
		const today = todayIsoLocal();
		const summary = computeStreaks(dates, today);
		const rate7 = computeConsistencyRate(dates, 7, today);
		const rate30 = computeConsistencyRate(dates, 30, today);

		if (dates.length === 0) {
			statusEl.setText('No YYYY-MM-DD daily notes found yet. Create a daily note like 2026-12-06.md to begin.');
			return;
		}

		const statsEl = contentEl.createDiv({
			cls: 'hshb-stats',
			attr: { role: 'region', 'aria-label': 'Habit streak summary' },
		});
		statsEl.createDiv({ cls: 'hshb-stat', text: `Current ${summary.current}d` });
		statsEl.createDiv({ cls: 'hshb-stat', text: `Longest ${summary.longest}d` });
		statsEl.createDiv({ cls: 'hshb-stat', text: `7d ${rate7}%` });
		statsEl.createDiv({ cls: 'hshb-stat', text: `30d ${rate30}%` });
		statsEl.createDiv({ cls: 'hshb-stat', text: `Total ${summary.totalDays}d` });

		const toolbar = contentEl.createDiv({
			cls: 'hshb-toolbar',
			attr: { role: 'group', 'aria-label': 'Heatmap range selector' },
		});
		const windows: Array<30 | 90 | 365> = [30, 90, 365];
		for (const days of windows) {
			const btn = toolbar.createEl('button', {
				text: `${days} days`,
				cls: this.windowDays === days ? 'mod-cta hshb-btn' : 'hshb-btn',
				attr: {
					type: 'button',
					'aria-pressed': String(this.windowDays === days),
					'aria-label': `Show last ${days} days`,
				},
			});
			btn.addEventListener('click', () => {
				this.windowDays = days;
				this.render();
			});
		}

		const copyBtn = toolbar.createEl('button', {
			text: 'Copy Markdown summary',
			cls: 'hshb-btn',
			attr: { type: 'button', 'aria-label': 'Copy habit streak summary as Markdown' },
		});
		copyBtn.addEventListener('click', async () => {
			const md = formatMarkdownScorecard(summary, rate7, rate30, today);
			try {
				if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
					await navigator.clipboard.writeText(md);
					statusEl.setText('Copied Markdown habit summary to clipboard.');
					new Notice('Copied habit streak summary.');
				} else {
					statusEl.setText('Clipboard API unavailable in this environment.');
				}
			} catch {
				statusEl.setText('Unable to copy summary to clipboard.');
			}
		});

		const cells = buildHeatmapBuckets(dates, this.windowDays, today);
		statusEl.setText(
			`Showing ${cells.length} days ending ${today}. Use arrow keys to inspect days or press Enter to open a daily note.`,
		);

		const grid = contentEl.createDiv({
			cls: 'hshb-grid',
			attr: { role: 'grid', 'aria-label': `Habit streak heatmap for last ${this.windowDays} days` },
		});

		const cellButtons: HTMLButtonElement[] = [];
		cells.forEach((cell, idx) => {
			const label = formatCellAriaLabel(cell);
			const cellBtn = grid.createEl('button', {
				cls: 'hshb-cell',
				attr: {
					type: 'button',
					role: 'gridcell',
					tabindex: idx === cells.length - 1 ? '0' : '-1',
					'data-level': String(cell.level),
					'aria-label': label,
					title: label,
				},
			});
			cellButtons.push(cellBtn);

			cellBtn.addEventListener('focus', () => {
				statusEl.setText(label);
			});

			cellBtn.addEventListener('click', async () => {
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

			cellBtn.addEventListener('keydown', (evt: KeyboardEvent) => {
				let nextIdx = -1;
				if (evt.key === 'ArrowRight') nextIdx = Math.min(cellButtons.length - 1, idx + 1);
				else if (evt.key === 'ArrowLeft') nextIdx = Math.max(0, idx - 1);
				else if (evt.key === 'ArrowDown') nextIdx = Math.min(cellButtons.length - 1, idx + 7);
				else if (evt.key === 'ArrowUp') nextIdx = Math.max(0, idx - 7);
				else if (evt.key === 'Home') nextIdx = 0;
				else if (evt.key === 'End') nextIdx = cellButtons.length - 1;

				if (nextIdx >= 0 && nextIdx !== idx) {
					evt.preventDefault();
					cellBtn.setAttr('tabindex', '-1');
					const nextBtn = cellButtons[nextIdx];
					if (nextBtn) {
						nextBtn.setAttr('tabindex', '0');
						nextBtn.focus();
					}
				}
			});
		});
	}

	onClose(): void {
		this.contentEl.empty();
		this.onCloseCleanup();
	}
}

class SettingsTab extends PluginSettingTab {
	plugin: HabitStreakHeatmapBasePlugin;

	constructor(app: App, plugin: HabitStreakHeatmapBasePlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl('h2', { text: 'Habit Streak Heatmap Base' });

		const quickSection = containerEl.createDiv({
			cls: 'hshb-settings-actions',
			attr: { role: 'region', 'aria-label': 'Habit heatmap actions' },
		});
		const openBtn = quickSection.createEl('button', {
			text: 'Open habit heatmap',
			cls: 'mod-cta hshb-btn',
			attr: { type: 'button', 'aria-label': 'Open Habit Streak Heatmap modal' },
		});
		openBtn.addEventListener('click', () => {
			this.plugin.openHeatmapModal();
		});

		renderProValueCard(containerEl, {
			pluginId: 'habit-streak-heatmap-base',
			surface: 'settings',
			proFeatures: [
				'Track unlimited habits across multiple .base views',
				'Compute longest streak, current streak, and 30-day completion rate',
				'Export clean Markdown habit scorecards into weekly review notes',
			],
		});

		const links = containerEl.createDiv({ cls: 'pf-notemods-links' });
		links.createEl('a', {
			text: 'Free Obsidian web tools',
			href: PRO_TOOLS_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		links.createEl('span', { text: ' | ' });
		links.createEl('a', {
			text: 'Starter vaults',
			href: PRO_STARTER_VAULT_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		links.createEl('span', { text: ' | ' });
		links.createEl('a', {
			text: 'Monthly option ($9/mo, cancel anytime)',
			href: PRO_MONTHLY_CHECKOUT_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
	}
}
