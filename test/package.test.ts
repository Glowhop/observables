import { describe, expect, it } from "bun:test";
import { resolve } from "node:path";
import ts from "typescript";

// Resolves the package by its own name, the way a TypeScript consumer would.
function resolveTypes(mode: ts.ResolutionMode) {
	const { resolvedModule } = ts.resolveModuleName(
		"@glowhop/observables",
		resolve(import.meta.dir, "consumer.ts"),
		{ module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16 },
		ts.sys,
		undefined,
		undefined,
		mode,
	);
	return resolvedModule?.resolvedFileName;
}

describe("package types", () => {
	it("gives ESM declarations to import and CommonJS ones to require", () => {
		expect(resolveTypes(ts.ModuleKind.ESNext)).toEndWith("dist/index.d.ts");
		expect(resolveTypes(ts.ModuleKind.CommonJS)).toEndWith("dist/index.d.cts");
	});
});
