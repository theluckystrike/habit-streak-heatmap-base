import { App, Notice, Plugin, PluginSettingTab } from 'obsidian';
import { renderProValueCard, PRO_TOOLS_URL, PRO_STARTER_VAULT_URL, PRO_MONTHLY_CHECKOUT_URL } from './license/pro-value-card';
export * from './core';

export default class HabitStreakHeatmapBasePlugin extends Plugin {
	async onload(): Promise<void> {
		this.addCommand({
			id: 'open-habit-streak-heatmap-base',
			name: 'Open Habit Streak Heatmap Base',
			callback: () => { new Notice('Habit Streak Heatmap Base is ready in your vault.'); },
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
