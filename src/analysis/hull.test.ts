import { describe, expect, test } from "vitest";
import { convexHull, smoothClosedPolygon, type Point } from "./hull";

describe("convexHull", () => {
	test("square with an interior point yields the 4 corners", () => {
		// Arrange
		const points: Point[] = [
			{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 },
			{ x: 5, y: 5 }, // interior — must be dropped
		];

		// Act
		const hull = convexHull(points);

		// Assert
		expect(hull).toHaveLength(4);
		expect(hull).not.toContainEqual({ x: 5, y: 5 });
	});

	test("collinear points collapse to the two extremes", () => {
		// Arrange
		const points: Point[] = [{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 10 }];

		// Act
		const hull = convexHull(points);

		// Assert
		expect(hull).toHaveLength(2);
	});

	test("fewer than 3 points return as-is", () => {
		expect(convexHull([{ x: 1, y: 2 }])).toEqual([{ x: 1, y: 2 }]);
	});
});

describe("smoothClosedPolygon", () => {
	test("doubles vertex count per Chaikin iteration and softens corners", () => {
		const square: Point[] = [
			{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 },
		];
		const smoothed = smoothClosedPolygon(square, 2);
		expect(smoothed).toHaveLength(16);
		expect(smoothed).not.toContainEqual({ x: 0, y: 0 });
		expect(smoothed).not.toContainEqual({ x: 100, y: 0 });
		expect(smoothed).not.toContainEqual({ x: 100, y: 100 });
		expect(smoothed).not.toContainEqual({ x: 0, y: 100 });
		for (const p of smoothed) {
			expect(p.x).toBeGreaterThanOrEqual(0);
			expect(p.x).toBeLessThanOrEqual(100);
			expect(p.y).toBeGreaterThanOrEqual(0);
			expect(p.y).toBeLessThanOrEqual(100);
		}
	});

	test("leaves degenerate polygons untouched", () => {
		const pair: Point[] = [{ x: 0, y: 0 }, { x: 10, y: 10 }];
		expect(smoothClosedPolygon(pair, 3)).toEqual(pair);
		expect(smoothClosedPolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }], 0)).toHaveLength(3);
	});
});
