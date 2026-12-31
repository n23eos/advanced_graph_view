/**
 * Smooth cubic-out easing for 2D viewport and 3D camera transitions.
 * Pure module so interpolation math and completion semantics are unit-tested.
 */

export const CAMERA_TRANSITION_MS = 260;

export function easeOutCubic(t: number): number {
	const clamped = Math.min(1, Math.max(0, t));
	const inv = 1 - clamped;
	return 1 - inv * inv * inv;
}

export interface Camera2DPose {
	x: number;
	y: number;
	scale: number;
}

export interface Camera3DPose {
	px: number;
	py: number;
	pz: number;
	tx: number;
	ty: number;
	tz: number;
	yaw: number;
	pitch: number;
}

export type CameraTransition =
	| {
		kind: "2d";
		startMs: number;
		durationMs: number;
		from: Camera2DPose;
		to: Camera2DPose;
	}
	| {
		kind: "3d";
		startMs: number;
		durationMs: number;
		from: Camera3DPose;
		to: Camera3DPose;
	};

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

/** Shortest signed angle delta so yaw wraps smoothly around ±π. */
function lerpAngle(a: number, b: number, t: number): number {
	let delta = (b - a) % (Math.PI * 2);
	if (delta > Math.PI) delta -= Math.PI * 2;
	else if (delta < -Math.PI) delta += Math.PI * 2;
	return a + delta * t;
}

export function sampleCamera2D(
	from: Camera2DPose,
	to: Camera2DPose,
	progress: number
): Camera2DPose {
	const e = easeOutCubic(progress);
	return {
		x: lerp(from.x, to.x, e),
		y: lerp(from.y, to.y, e),
		scale: lerp(from.scale, to.scale, e),
	};
}

export function sampleCamera3D(
	from: Camera3DPose,
	to: Camera3DPose,
	progress: number
): Camera3DPose {
	const e = easeOutCubic(progress);
	return {
		px: lerp(from.px, to.px, e),
		py: lerp(from.py, to.py, e),
		pz: lerp(from.pz, to.pz, e),
		tx: lerp(from.tx, to.tx, e),
		ty: lerp(from.ty, to.ty, e),
		tz: lerp(from.tz, to.tz, e),
		yaw: lerpAngle(from.yaw, to.yaw, e),
		pitch: lerp(from.pitch, to.pitch, e),
	};
}

export function transitionProgress(anim: CameraTransition, nowMs: number): number {
	if (anim.durationMs <= 0) return 1;
	return Math.min(1, Math.max(0, (nowMs - anim.startMs) / anim.durationMs));
}
