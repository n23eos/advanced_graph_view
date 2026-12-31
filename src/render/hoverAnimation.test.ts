import { describe, expect, test } from "vitest";
import {
	HOVER_CYCLE_MS,
	HOVER_IN_CHARGE_MS,
	HOVER_IN_TRAVEL_MS,
	HOVER_OUT_RIPPLE_MS,
	HOVER_OUT_TRAVEL_MS,
	cycleElapsed,
	sampleEvenly,
	sampleIncomingPhase,
	sampleOutgoingPhase,
	staggerDelay,
} from "./hoverAnimation";

describe("hoverAnimation", () => {
	test("sampleEvenly returns bounded evenly distributed ids", () => {
		expect(sampleEvenly([1, 2, 3], 10)).toEqual([1, 2, 3]);
		expect(sampleEvenly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0)).toEqual([]);
		const picked = sampleEvenly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5);
		expect(picked).toHaveLength(5);
		expect(picked[0]).toBeLessThan(picked[4]);
	});

	test("staggerDelay spans 0..max cleanly", () => {
		expect(staggerDelay(0, 1)).toBe(0);
		expect(staggerDelay(0, 4)).toBe(0);
		expect(staggerDelay(3, 4)).toBeGreaterThan(staggerDelay(1, 4));
	});

	test("outgoing plays comet first, then expanding target ripple, then completes", () => {
		const midComet = sampleOutgoingPhase(HOVER_OUT_TRAVEL_MS * 0.5, 0);
		expect(midComet.done).toBe(false);
		expect(midComet.cometAlpha).toBeGreaterThan(0);
		expect(midComet.cometHead).toBeGreaterThan(midComet.cometTail);
		expect(midComet.rippleAlpha).toBe(0);

		const midRipple = sampleOutgoingPhase(HOVER_OUT_TRAVEL_MS + HOVER_OUT_RIPPLE_MS * 0.5, 0);
		expect(midRipple.done).toBe(false);
		expect(midRipple.cometAlpha).toBe(0);
		expect(midRipple.ripple).toBeGreaterThan(0);
		expect(midRipple.rippleAlpha).toBeGreaterThan(0);

		const end = sampleOutgoingPhase(HOVER_OUT_TRAVEL_MS + HOVER_OUT_RIPPLE_MS + 10, 0);
		expect(end.done).toBe(true);
		expect(end.rippleAlpha).toBe(0);
	});

	test("incoming contracts source ring, streams twin beads inward, flashes center, then completes", () => {
		const charge = sampleIncomingPhase(HOVER_IN_CHARGE_MS * 0.5, 0);
		expect(charge.done).toBe(false);
		expect(charge.chargeAlpha).toBeGreaterThan(0);
		expect(charge.charge).toBeGreaterThan(0);
		expect(charge.charge).toBeLessThan(1);

		const travel = sampleIncomingPhase(HOVER_IN_CHARGE_MS * 0.35 + HOVER_IN_TRAVEL_MS * 0.5, 0);
		expect(travel.beads).toHaveLength(2);
		expect(travel.beads[0]).toBeGreaterThan(travel.beads[1]);
		expect(travel.beadAlpha).toBeGreaterThan(0);

		const flash = sampleIncomingPhase(HOVER_IN_CHARGE_MS * 0.35 + HOVER_IN_TRAVEL_MS * 0.98, 0);
		expect(flash.arriveFlash).toBeGreaterThan(0);

		const end = sampleIncomingPhase(1600, 0);
		expect(end.done).toBe(true);
		expect(end.beads).toHaveLength(0);
		expect(end.arriveFlash).toBe(0);
	});

	test("cycleElapsed wraps smoothly inside HOVER_CYCLE_MS", () => {
		expect(cycleElapsed(-50)).toBe(0);
		expect(cycleElapsed(250)).toBe(250);
		expect(cycleElapsed(HOVER_CYCLE_MS + 120)).toBe(120);
	});
});
