import { describe, it, expect } from 'vitest';
import {
	buildHeatmapBuckets,
	computeConsistencyRate,
	computeStreaks,
	formatCellAriaLabel,
	formatMarkdownScorecard,
	parseValidIsoDate,
} from '../src/core';
import {
	PRO_MONTHLY_CHECKOUT_URL,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_HEADLINE,
	PRO_VALUE_PRICE_LOCK,
	TIER2_CUTOFF_MS,
} from '../src/license/pro-value-card';

describe('habit-streak-heatmap-base', () => {
	it('computes current and longest streaks accurately', () => {
		const s = computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05']);
		expect(s.longest).toBe(3);
		expect(s.current).toBe(1);
		expect(s.totalDays).toBe(4);
	});

	it('rejects impossible calendar dates and resets broken current streaks against referenceDate', () => {
		expect(parseValidIsoDate('2026-02-29')).toBeNull();
		expect(parseValidIsoDate('2024-02-29')).not.toBeNull();
		const broken = computeStreaks(['2026-12-01', '2026-12-02', '2026-02-30'], '2026-12-06');
		expect(broken).toEqual({ current: 0, longest: 2, totalDays: 2 });
		const active = computeStreaks(['2026-12-04', '2026-12-05'], '2026-12-06');
		expect(active.current).toBe(2);
	});

	it('computes rolling consistency rate and heatmap intensity buckets', () => {
		const dates = ['2026-12-01', '2026-12-03', '2026-12-05', '2026-12-05', '2026-12-06'];
		expect(computeConsistencyRate(dates, 10, '2026-12-06')).toBe(40);
		const cells = buildHeatmapBuckets(dates, 3, '2026-12-06');
		expect(cells).toEqual([
			{ date: '2026-12-04', count: 0, level: 0 },
			{ date: '2026-12-05', count: 2, level: 2 },
			{ date: '2026-12-06', count: 1, level: 1 },
		]);
	});

	it('guards against non-finite window sizes and null date arrays', () => {
		expect(computeConsistencyRate(['2026-12-06'], Number.NaN, '2026-12-06')).toBe(100);
		const cells = buildHeatmapBuckets(null as unknown as string[], Number.NaN, '2026-12-06');
		expect(cells).toEqual([{ date: '2026-12-06', count: 0, level: 0 }]);
	});

	it('formats accessible cell ARIA labels and Markdown scorecards', () => {
		expect(formatCellAriaLabel({ date: '2026-12-04', count: 0, level: 0 })).toBe(
			'2026-12-04, no daily entries',
		);
		expect(formatCellAriaLabel({ date: '2026-12-05', count: 1, level: 1 })).toBe(
			'2026-12-05, 1 daily entry',
		);
		expect(formatCellAriaLabel({ date: '2026-12-06', count: 3, level: 3 })).toBe(
			'2026-12-06, 3 daily entries',
		);
		const md = formatMarkdownScorecard({ current: 4, longest: 12, totalDays: 40 }, 86, 70, '2026-12-06');
		expect(md).toContain('## Habit Streak Summary (2026-12-06)');
		expect(md).toContain('Current streak: 4 days');
		expect(md).toContain('30-day consistency: 70%');
	});

	it('keeps dual Pro checkout options and 278+ NoteMods copy intact', () => {
		expect(TIER2_CUTOFF_MS).toBe(Date.parse('2026-12-04T00:00:00Z'));
		expect(PRO_SPONSOR_CHECKOUT_URL).toContain('tier_id=690565&frequency=one-time');
		expect(PRO_MONTHLY_CHECKOUT_URL).toContain('tier_id=690564&frequency=recurring');
		expect(PRO_VALUE_HEADLINE).toContain('278+');
		expect(PRO_VALUE_PRICE_LOCK).toContain('cancel anytime');
		expect(PRO_SPONSOR_CHECKOUT_URL).not.toContain('666162');
	});
});
