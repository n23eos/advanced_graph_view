/**
 * Pure phase choreography for distinct hover animations:
 * - Outgoing (`hovered → target`): outward luminous comet + expanding target ripple.
 * - Incoming (`source → hovered`): contracting source charge ring + twin inward beads + center absorption halo.
 */
import { easeOutCubic } from "./cameraTransition";

export const HOVER_ANIM_OUT_LIMIT = 20;
export const HOVER_ANIM_IN_LIMIT = 20;
export const HOVER_OUT_TRAVEL_MS = 620;
export const HOVER_OUT_RIPPLE_MS = 380;
export const HOVER_IN_CHARGE_MS = 220;
export const HOVER_IN_TRAVEL_MS = 640;
export const HOVER_STAGGER_MS = 120;
/** Calm repeating cycle length while the pointer remains over a note. */
export const HOVER_CYCLE_MS = 1600;

export function cycleElapsed(elapsedMs: number): number {
	const safe = Math.max(0, elapsedMs);
	return safe % HOVER_CYCLE_MS;
}

const HOVER_OUT_TAIL = 0.24;
const HOVER_IN_TRAVEL_OFFSET_MS = HOVER_IN_CHARGE_MS * 0.35;
const HOVER_IN_SECOND_BEAD_LAG = 0.22;
const HOVER_IN_FLASH_MS = 180;

export interface OutgoingPhase {
	done: boolean;
	cometHead: number;
	cometTail: number;
	cometAlpha: number;
	ripple: number;
	rippleAlpha: number;
}

export interface IncomingPhase {
	done: boolean;
	/** 1 → 0 contracting radius factor around the source node. */
	charge: number;
	chargeAlpha: number;
	/** Normalized positions (0 = source, 1 = hovered center) for twin droplets. */
	beads: number[];
	beadAlpha: number;
	/** 0..1 resonance pulse at the hovered center upon arrival. */
	arriveFlash: number;
}

function easeInOutQuad(t: number): number {
	const c = Math.min(1, Math.max(0, t));
	return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/** Deterministic evenly spaced subset so giant hubs stay readable and fast. */
export function sampleEvenly(ids: readonly number[], limit: number): number[] {
	const count = Math.max(0, Math.min(ids.length, Math.floor(limit)));
	if (count === 0) return [];
	if (count === ids.length) return ids.slice();
	const out = new Array<number>(count);
	const stride = ids.length / count;
	for (let i = 0; i < count; i++) {
		out[i] = ids[Math.min(ids.length - 1, Math.floor((i + 0.5) * stride))];
	}
	return out;
}

export function staggerDelay(index: number, count: number): number {
	if (count <= 1) return 0;
	return (Math.max(0, index) / (count - 1)) * HOVER_STAGGER_MS;
}

/** Outgoing comet (`0..travel`) followed by expanding ripple on the target node (`travel..+ripple`). */
export function sampleOutgoingPhase(elapsedMs: number, delayMs = 0): OutgoingPhase {
	const local = elapsedMs - delayMs;
	if (local < 0) {
		return { done: false, cometHead: 0, cometTail: 0, cometAlpha: 0, ripple: 0, rippleAlpha: 0 };
	}
	if (local <= HOVER_OUT_TRAVEL_MS) {
		const u = local / HOVER_OUT_TRAVEL_MS;
		const head = easeOutCubic(u);
		return {
			done: false,
			cometHead: head,
			cometTail: Math.max(0, head - HOVER_OUT_TAIL),
			cometAlpha: 1 - 0.25 * u,
			ripple: 0,
			rippleAlpha: 0,
		};
	}
	const rLocal = local - HOVER_OUT_TRAVEL_MS;
	if (rLocal <= HOVER_OUT_RIPPLE_MS) {
		const r = rLocal / HOVER_OUT_RIPPLE_MS;
		return {
			done: false,
			cometHead: 1,
			cometTail: 1,
			cometAlpha: 0,
			ripple: easeOutCubic(r),
			rippleAlpha: (1 - r) * (1 - r),
		};
	}
	return { done: true, cometHead: 1, cometTail: 1, cometAlpha: 0, ripple: 1, rippleAlpha: 0 };
}

/** Incoming contracting source ring + twin gliding beads + center arrival flash. */
export function sampleIncomingPhase(elapsedMs: number, delayMs = 0): IncomingPhase {
	const local = elapsedMs - delayMs;
	if (local < 0) {
		return { done: false, charge: 1, chargeAlpha: 0, beads: [], beadAlpha: 0, arriveFlash: 0 };
	}

	let charge = 0;
	let chargeAlpha = 0;
	if (local <= HOVER_IN_CHARGE_MS) {
		const c = local / HOVER_IN_CHARGE_MS;
		charge = 1 - easeOutCubic(c);
		chargeAlpha = Math.sin(c * Math.PI);
	}

	const travelLocal = local - HOVER_IN_TRAVEL_OFFSET_MS;
	const beads: number[] = [];
	let beadAlpha = 0;
	if (travelLocal >= 0 && travelLocal <= HOVER_IN_TRAVEL_MS * (1 + HOVER_IN_SECOND_BEAD_LAG)) {
		const u1 = travelLocal / HOVER_IN_TRAVEL_MS;
		const u2 = u1 - HOVER_IN_SECOND_BEAD_LAG;
		if (u1 >= 0 && u1 <= 1) beads.push(easeInOutQuad(u1));
		if (u2 >= 0 && u2 <= 1) beads.push(easeInOutQuad(u2));
		const fadeIn = Math.min(1, u1 / 0.15);
		const fadeOut = u2 > 0.78 ? Math.max(0, 1 - (u2 - 0.78) / 0.22) : 1;
		beadAlpha = fadeIn * fadeOut;
	}

	const flashStart = HOVER_IN_TRAVEL_OFFSET_MS + HOVER_IN_TRAVEL_MS * 0.92;
	let arriveFlash = 0;
	if (local >= flashStart && local <= flashStart + HOVER_IN_FLASH_MS) {
		const f = (local - flashStart) / HOVER_IN_FLASH_MS;
		arriveFlash = Math.sin(f * Math.PI);
	}

	const endMs = Math.max(
		HOVER_IN_CHARGE_MS,
		HOVER_IN_TRAVEL_OFFSET_MS + HOVER_IN_TRAVEL_MS * (1 + HOVER_IN_SECOND_BEAD_LAG),
		flashStart + HOVER_IN_FLASH_MS
	);
	return {
		done: local > endMs,
		charge,
		chargeAlpha,
		beads,
		beadAlpha,
		arriveFlash,
	};
}
