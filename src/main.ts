import { App, Notice, Plugin, PluginSettingTab } from 'obsidian';
import { computeConsistencyRate, computeStreaks, parseValidIsoDate } from './core';
import { renderProValueCard, PRO_TOOLS_URL, PRO_STARTER_VAULT_URL, PRO_MONTHLY_CHECKOUT_URL } from './license/pro-value-card';
export * from './core';

function todayIsoLocal(): string {
	const now = new Date();
	const y = String(now.getFullYear()).padStart(4, '0');
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export default class HabitStreakHeatmapBasePlugin extends Plugin {
	async onload(): Promise<void> {
		this.addCommand({
			id: 'open-habit-streak-heatmap-base',
			name: 'Open Habit Streak Heatmap Base',
			callback: () => {
				const dailyDates = this.app.vault
					.getMarkdownFiles()
					.map((f) => f.basename)
					.filter((name) => parseValidIsoDate(name) !== null);
				if (dailyDates.length === 0) {
					new Notice('No YYYY-MM-DD daily notes found in this vault yet.');
					return;
				}
				const today = todayIsoLocal();
				const streaks = computeStreaks(dailyDates, today);
				const rate30 = computeConsistencyRate(dailyDates, 30, today);
				new Notice(`Streak ${streaks.current}d | Longest ${streaks.longest}d | 30d consistency ${rate30}%`);
			},
		});
		this.addSettingTab(new SettingsTab(this.app, this));
	}
	onunload(): void {}
}

class SettingsTab extends PluginSettingTab {
	plugin: HabitStreakHeatmapBasePlugin;
	constructor(app: App, plugin: HabitStreakHeatmapBasePlugin) { super(app, plugin); this.plugin = plugin; }
	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl('h2', { text: 'Habit Streak Heatmap Base' });
		renderProValueCard(containerEl, { pluginId: 'habit-streak-heatmap-base', surface: 'settings', proFeatures: ["Track unlimited habits across multiple .base views", "Compute longest streak, current streak, and 30-day completion rate", "Export clean Markdown habit scorecards into weekly review notes"] });
		const links = containerEl.createDiv({ cls: 'pf-notemods-links' });
		links.createEl('a', { text: 'Free Obsidian web tools', href: PRO_TOOLS_URL });
		links.createEl('span', { text: ' | ' });
		links.createEl('a', { text: 'Starter vaults', href: PRO_STARTER_VAULT_URL });
		links.createEl('span', { text: ' | ' });
		links.createEl('a', { text: 'Monthly option ($9)', href: PRO_MONTHLY_CHECKOUT_URL });
	}
}
