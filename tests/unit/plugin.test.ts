import { test } from "node:test";
import assert from "node:assert/strict";
import plugin from "../../dist/index.js";

test("NASA reader uses injected Python and exposes UAVSAR layer selection", async () => {
    const requests = [];
    plugin.initialize({
        directory: "/plugins/nasa",
        scientific: { backendDirectory: "/nova/scientific/backend" },
        python: {
            async run(script, args, options) {
                requests.push({ script, args, options });
                return {
                    stdout: args.includes("--identify")
                        ? '"uavsar"'
                        : '{"width":8,"height":4,"productType":"uavsar","supportsCrop":false}',
                    stderr: ""
                };
            }
        }
    });
    assert.equal(await plugin.canOpen("/source.ann", {}), true);
    const image = await plugin.open("/source.ann", {});
    assert.equal(image.sourceSelectorLabel, "UAVSAR layer");
    assert.equal(image.supportsCrop, false);
    assert.equal(image.productType, "uavsar");
    assert.ok(
        requests.every(
            request =>
                request.script === "backend/runtime.py" &&
                request.args[0] === "/nova/scientific/backend"
        )
    );
    assert.ok(
        requests.every(
            request => request.options.requirements === "requirements.txt"
        )
    );

    await plugin.readPixel(
        "/source.ann",
        1,
        2,
        { managedDependencies: false, rasterBand: 5 },
        "power"
    );
    assert.equal(requests.at(-1).options.requirements, undefined);
    assert.deepEqual(requests.at(-1).args.slice(-2), ["--tiff-band", "5"]);

    const controller = new AbortController();
    await plugin.exportNumerical(
        "/source.ann",
        "/samples.npz",
        { format: "npz", signal: controller.signal },
        {}
    );
    assert.equal(requests.at(-1).options.signal, controller.signal);
});

test("UAVSAR annotation grouping keeps local rasters and excludes escaping paths", async () => {
    const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const path = await import("node:path");
    const directory = await mkdtemp(path.join(tmpdir(), "nasa-references-"));
    try {
        const file = path.join(directory, "product.ann");
        await writeFile(
            file,
            "slcHH = HH.slc ; source\nmlcHHHH = 'HHHH.mlc'\ngrdHHVV = ../outside.grd\nslcHV = /absolute.slc\n"
        );
        assert.deepEqual(
            (await plugin.referencedFiles(file, {})).sort(),
            [
                path.join(directory, "HH.slc"),
                path.join(directory, "HHHH.mlc")
            ].sort()
        );
        assert.deepEqual(
            await plugin.referencedFiles(path.join(directory, "HH.slc"), {}),
            []
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("oversized annotations are not parsed or grouped", async () => {
    const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const path = await import("node:path");
    const directory = await mkdtemp(
        path.join(tmpdir(), "nasa-large-annotation-")
    );
    try {
        const file = path.join(directory, "oversized.ann");
        await writeFile(
            file,
            "slcHH = must-not-be-grouped.slc\n" + " ".repeat(5 * 1024 * 1024)
        );
        assert.deepEqual(await plugin.referencedFiles(file, {}), []);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});
