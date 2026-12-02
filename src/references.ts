import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const maxJsonBytes = 5 * 1024 * 1024;

/**
 * Identify annotation-owned rasters without reading their sample arrays.
 *
 * @param filePath - Selected annotation or raster path.
 * @returns Absolute local companion paths owned by this annotation.
 */
export async function referencedFiles(filePath: string): Promise<string[]> {
    const files = [filePath];
    const referenced = new Set<string>();
    for (const file of files.filter(
        file => path.extname(file).toLowerCase() === ".ann"
    )) {
        if ((await stat(file)).size > maxJsonBytes) {
            continue;
        }
        const text = await readFile(file, "utf8");
        for (const line of text.split(/\r?\n/)) {
            const match = line
                .split(";", 1)[0]!
                .match(
                    /^\s*(?:slc(?:HH|HV|VH|VV)|(?:mlc|grd)(?:HHHH|HVHV|VVVV|HHHV|HHVV|HVVV))\s*(?:\([^)]*\))?\s*=\s*(.*?)\s*$/i
                );
            if (!match) {
                continue;
            }
            const name = match[1]!.replace(/^["']|["']$/g, "");
            if (path.isAbsolute(name) || /[:\\]/.test(name)) {
                continue;
            }
            const resolved = path.resolve(path.dirname(file), name);
            const relative = path.relative(path.dirname(file), resolved);
            if (
                relative !== ".." &&
                !relative.startsWith(`..${path.sep}`) &&
                !path.isAbsolute(relative)
            ) {
                referenced.add(resolved);
            }
        }
    }
    return [...referenced];
}
