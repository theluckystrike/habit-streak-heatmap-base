import { describe, it, expect } from 'vitest';
import { computeStreaks } from '../src/core';

describe('habit-streak-heatmap-base', () => {
	it('computes current and longest streaks accurately', () => {
		const s = computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05']);
		expect(s.longest).toBe(3);
		expect(s.current).toBe(1);
		expect(s.totalDays).toBe(4);
	});
});
