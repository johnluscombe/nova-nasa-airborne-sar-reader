import {
    clickRibbon,
    selectRibbonFor,
    createWorkspace,
    chooseFile
} from "../support/helpers";
import { test, expect, python } from "../support/fixtures";
import { existsSync, readdirSync, copyFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execute = promisify(execFile);

test("UAVSAR ZIP layers preserve power and complex values, coordinates, and saved selection", async ({
    application,
    profile
}) => {
    const archive = path.join(profile, "polsar.zip");

    await execute(python, [
        "-B",
        "-c",
        `import pathlib,runpy,sys,zipfile,shutil
root=pathlib.Path(sys.argv[2])/'polsar'
runpy.run_path(sys.argv[1])['write_uavsar'](root,8,4)
with zipfile.ZipFile(sys.argv[3],'w') as archive:
 for file in root.iterdir(): archive.write(file,'polsar/'+file.name)
shutil.rmtree(root)`,
        path.resolve("examples/data/uavsar/generate-uavsar.py"),
        profile,
        archive
    ]);

    const page = await application.firstWindow();
    const workspace = await createWorkspace(application, page, profile);

    await chooseFile(application, archive);
    await clickRibbon(page, "Add Image");

    const image = page.getByRole("article", {
        name: "synthetic-polsar.ann",
        exact: true
    });

    await expect(
        image.getByRole("img", { name: "synthetic-polsar.ann", exact: true })
    ).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(1);

    await clickRibbon(page, "Metadata");

    const selector = image.getByRole("combobox", { name: "UAVSAR layer" });

    await selector.click();
    await page
        .getByRole("option", { name: "MLC / HHHH (5)", exact: true })
        .click();

    await expect(image).toContainText(
        "Stored linear power (not squared again)"
    );

    const source = path.join(
        profile,
        "imports",
        readdirSync(path.join(profile, "imports"))[0]!,
        "polsar/synthetic-polsar.ann"
    );

    expect(
        await page.evaluate(
            source =>
                window.images!.pixel(
                    source,
                    "nova.nasa-airborne-sar-reader",
                    2,
                    3,
                    undefined,
                    5
                ),
            source
        )
    ).toMatchObject({ value: 6 });

    await selector.click();
    await page
        .getByRole("option", { name: "MLC / HHHV (8)", exact: true })
        .click();
    await clickRibbon(page, "Scaling");
    await page
        .getByRole("menuitemradio", { name: "Real", exact: true })
        .click();

    expect(
        await page.evaluate(
            source =>
                window.images!.pixel(
                    source,
                    "nova.nasa-airborne-sar-reader",
                    2,
                    3,
                    "real",
                    8
                ),
            source
        )
    ).toMatchObject({ value: 16 });

    await selector.click();
    await page
        .getByRole("option", { name: "GRD / HHHH (11)", exact: true })
        .click();
    await clickRibbon(page, "Axes");

    await expect(
        image.getByRole("img", {
            name: "X axis: Longitude (degree)",
            exact: true
        })
    ).toBeVisible();

    for (const action of ["Crop", "Form SICD", "Create SIDD"]) {
        if (action !== "Crop") {
            await selectRibbonFor(page, "Metadata");

            await expect(
                page.getByRole("button", { name: action, exact: true })
            ).toHaveCount(0);

            continue;
        }

        await selectRibbonFor(page, action);

        await expect(
            page.getByRole("button", { name: action, exact: true })
        ).toBeDisabled();
    }

    // Reopen from disk to verify persistence beyond the current widget state.
    await clickRibbon(page, "Close");
    await chooseFile(application, workspace);
    await clickRibbon(page, "Open");

    await expect(
        image.getByRole("img", { name: "synthetic-polsar.ann", exact: true })
    ).toBeVisible();

    await clickRibbon(page, "Metadata");

    await expect(selector).toHaveValue("GRD / HHHH (11)");

    const output = path.join(profile, "uavsar.png");

    await application.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = async () => ({ canceled: false, filePath });
    }, output);
    await clickRibbon(page, "Save");

    await expect.poll(() => existsSync(output)).toBe(true);
});
