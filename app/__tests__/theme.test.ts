// Every colour is defined once, in src/theme.ts, and every screen reads it
// from there (decision 27 in 10, CP-41). This test fails if a hex or rgb
// colour is written anywhere else in the app's source.
import fs from "fs";
import path from "path";

const SOURCE = path.join(__dirname, "..", "src");
const THEME = path.join(SOURCE, "theme.ts");

// #abc, #aabbcc or #aabbccdd, and rgb( or rgba(
const COLOUR = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b|rgba?\(/;

// Every .ts and .tsx file under a folder, including subfolders
function sourceFiles(folder: string): string[] {
    const files: string[] = [];
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
        const full = path.join(folder, entry.name);
        if (entry.isDirectory()) {
            files.push(...sourceFiles(full));
        } else if (/\.tsx?$/.test(entry.name)) {
            files.push(full);
        }
    }
    return files;
}

test("colours are written only in theme.ts", () => {
    const offending: string[] = [];

    for (const file of sourceFiles(SOURCE)) {
        if (file === THEME) {
            continue;
        }
        const lines = fs.readFileSync(file, "utf8").split("\n");
        lines.forEach((line, index) => {
            if (COLOUR.test(line)) {
                const where = path.relative(SOURCE, file);
                offending.push(`${where}:${index + 1}: ${line.trim()}`);
            }
        });
    }

    expect(offending).toEqual([]);
});

test("the theme file itself still defines the colours", () => {
    const theme = fs.readFileSync(THEME, "utf8");
    expect(theme).toMatch(COLOUR);
});
