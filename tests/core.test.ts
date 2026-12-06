import { describe, it, expect } from 'vitest';
import {
	buildHeatmapBuckets,
	computeConsistencyRate,
	computeStreaks,
	parseValidIsoDate,
} from '../src/core';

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
});
