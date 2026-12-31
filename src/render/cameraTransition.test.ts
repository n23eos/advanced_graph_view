import { describe, expect, test } from "vitest";
import {
	easeOutCubic,
	sampleCamera2D,
	sampleCamera3D,
	transitionProgress,
	type CameraTransition,
} from "./cameraTransition";

describe("cameraTransition", () => {
	test("easeOutCubic starts at 0, ends at 1, and decelerates", () => {
		expect(easeOutCubic(-1)).toBe(0);
		expect(easeOutCubic(0)).toBe(0);
		expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 5);
		expect(easeOutCubic(1)).toBe(1);
		expect(easeOutCubic(2)).toBe(1);
	});

	test("interpolates 2D poses accurately", () => {
		const from = { x: 0, y: 10, scale: 1 };
		const to = { x: 100, y: -10, scale: 2 };
		expect(sampleCamera2D(from, to, 0)).toEqual(from);
		expect(sampleCamera2D(from, to, 1)).toEqual(to);
		const mid = sampleCamera2D(from, to, 0.5);
		expect(mid.x).toBeCloseTo(87.5, 4);
		expect(mid.scale).toBeCloseTo(1.875, 4);
	});

	test("wraps 3D yaw along the shortest arc", () => {
		const from = { px: 0, py: 0, pz: 10, tx: 0, ty: 0, tz: 0, yaw: Math.PI - 0.1, pitch: 0 };
		const to = { px: 0, py: 0, pz: 20, tx: 0, ty: 0, tz: 0, yaw: -Math.PI + 0.1, pitch: 0.2 };
		const mid = sampleCamera3D(from, to, 0.5);
		// Distance across seam is 0.2 rad, not ~6.08 rad.
		expect(Math.abs(mid.yaw)).toBeGreaterThan(Math.PI - 0.2);
		expect(mid.pitch).toBeCloseTo(0.175, 4);
	});

	test("zero duration snaps immediately to 1", () => {
		const anim: CameraTransition = {
			kind: "2d",
			startMs: 100,
			durationMs: 0,
			from: { x: 0, y: 0, scale: 1 },
			to: { x: 10, y: 10, scale: 2 },
		};
		expect(transitionProgress(anim, 100)).toBe(1);
	});
});
