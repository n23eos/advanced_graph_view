import { BindGroup, Texture } from "pixi.js";
import { describe, expect, test, vi } from "vitest";

import { EdgeMesh } from "./EdgeMesh";

describe("EdgeMesh texture lifecycle", () => {
	test("keeps the shared mesh shader bind group usable after teardown", () => {
		const edges = new EdgeMesh(new Uint32Array([0, 1]), 0xffffff, 1);
		edges.setPalette(null, 0xffffff, 0x000000);
		const source = edges.mesh.texture.source;
		const unload = vi.spyOn(source, "unload");
		const sharedShaderGroup = new BindGroup({ 0: source });

		edges.destroy();

		expect(() => sharedShaderGroup.setResource(Texture.WHITE.source, 0)).not.toThrow();
		expect(source.destroyed).toBe(false);
		expect(unload).toHaveBeenCalledOnce();
		sharedShaderGroup.destroy();
	});
});
