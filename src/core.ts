export interface StreakSummary {
	current: number;
	longest: number;
	totalDays: number;
}

export interface HeatmapCell {
	date: string;
	count: number;
	level: 0 | 1 | 2 | 3 | 4;
}

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseValidIsoDate(raw: string): number | null {
	const trimmed = String(raw || '').trim();
	const match = ISO_DATE_RE.exec(trimmed);
	if (!match) return null;
	const year = Number.parseInt(match[1] ?? '', 10);
	const month = Number.parseInt(match[2] ?? '', 10);
	const day = Number.parseInt(match[3] ?? '', 10);
	if (month < 1 || month > 12 || day < 1 || day > 31) return null;
	const ms = Date.UTC(year, month - 1, day);
	const dt = new Date(ms);
	if (dt.getUTCFullYear() !== year || dt.getUTCMonth() + 1 !== month || dt.getUTCDate() !== day) {
		return null;
	}
	return Math.floor(ms / MS_PER_DAY);
}

function epochDayToIso(epochDay: number): string {
	const dt = new Date(Math.trunc(epochDay) * MS_PER_DAY);
	const y = String(dt.getUTCFullYear()).padStart(4, '0');
	const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
	const d = String(dt.getUTCDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function computeStreaks(completedDates: readonly string[], referenceDate?: string): StreakSummary {
	if (!Array.isArray(completedDates) || completedDates.length === 0) {
		return { current: 0, longest: 0, totalDays: 0 };
	}
	const validDays = Array.from(
		new Set(
			completedDates
				.map((d) => parseValidIsoDate(d))
				.filter((day): day is number => day !== null),
		),
	).sort((a, b) => a - b);

	if (validDays.length === 0) return { current: 0, longest: 0, totalDays: 0 };

	let longest = 1;
	let cur = 1;
	for (let i = 1; i < validDays.length; i++) {
		if (validDays[i]! - validDays[i - 1]! === 1) {
			cur += 1;
			if (cur > longest) longest = cur;
		} else {
			cur = 1;
		}
	}

	let current = cur;
	if (referenceDate) {
		const refDay = parseValidIsoDate(referenceDate);
		const lastDay = validDays[validDays.length - 1]!;
		if (refDay !== null && refDay - lastDay > 1) {
			current = 0;
		}
	}

	return { current, longest, totalDays: validDays.length };
}

export function computeConsistencyRate(
	completedDates: readonly string[],
	windowDays: number,
	referenceDate: string,
): number {
	const refDay = parseValidIsoDate(referenceDate);
	const safeWindow = Number.isFinite(windowDays) ? windowDays : 1;
	const span = Math.max(1, Math.trunc(safeWindow));
	if (refDay === null || !Array.isArray(completedDates) || completedDates.length === 0) {
		return 0;
	}
	const startDay = refDay - span + 1;
	const uniqueInWindow = new Set<number>();
	for (const raw of completedDates) {
		const day = parseValidIsoDate(raw);
		if (day !== null && day >= startDay && day <= refDay) {
			uniqueInWindow.add(day);
		}
	}
	return Math.round((uniqueInWindow.size / span) * 100);
}

export function buildHeatmapBuckets(
	completedDates: readonly string[],
	days: number,
	referenceDate: string,
): HeatmapCell[] {
	const refDay = parseValidIsoDate(referenceDate);
	const safeDays = Number.isFinite(days) ? days : 1;
	const span = Math.max(1, Math.min(366, Math.trunc(safeDays)));
	if (refDay === null) return [];

	const counts = new Map<number, number>();
	if (Array.isArray(completedDates)) {
		for (const raw of completedDates) {
			const day = parseValidIsoDate(raw);
			if (day !== null) {
				counts.set(day, (counts.get(day) ?? 0) + 1);
			}
		}
	}

	const cells: HeatmapCell[] = [];
	const startDay = refDay - span + 1;
	for (let day = startDay; day <= refDay; day++) {
		const count = counts.get(day) ?? 0;
		const level: 0 | 1 | 2 | 3 | 4 = count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;
		cells.push({ date: epochDayToIso(day), count, level });
	}
	return cells;
}

export function formatCellAriaLabel(cell: HeatmapCell): string {
	if (cell.count <= 0) {
		return `${cell.date}, no daily entries`;
	}
	return `${cell.date}, ${cell.count} daily ${cell.count === 1 ? 'entry' : 'entries'}`;
}

export function formatMarkdownScorecard(
	summary: StreakSummary,
	rate7: number,
	rate30: number,
	referenceDate: string,
): string {
	const safeDate = parseValidIsoDate(referenceDate) !== null ? referenceDate : 'unknown';
	return [
		`## Habit Streak Summary (${safeDate})`,
		`- Current streak: ${summary.current} days`,
		`- Longest streak: ${summary.longest} days`,
		`- 7-day consistency: ${rate7}%`,
		`- 30-day consistency: ${rate30}%`,
		`- Total tracked days: ${summary.totalDays}`,
	].join('\n');
}
