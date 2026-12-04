export interface StreakSummary {
	current: number;
	longest: number;
	totalDays: number;
}

export function computeStreaks(completedDates: string[]): StreakSummary {
	if (!Array.isArray(completedDates) || completedDates.length === 0) {
		return { current: 0, longest: 0, totalDays: 0 };
	}
	const unique = Array.from(new Set(completedDates.map((d) => String(d || '').trim()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))).sort();
	if (unique.length === 0) return { current: 0, longest: 0, totalDays: 0 };
	let longest = 1;
	let cur = 1;
	for (let i = 1; i < unique.length; i++) {
		const prev = Date.parse(unique[i - 1] + 'T00:00:00Z');
		const next = Date.parse(unique[i] + 'T00:00:00Z');
		if (Math.round((next - prev) / 86400000) === 1) {
			cur++;
			if (cur > longest) longest = cur;
		} else {
			cur = 1;
		}
	}
	return { current: cur, longest, totalDays: unique.length };
}
