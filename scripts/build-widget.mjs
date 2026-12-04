// Turns widget/index.ts and widget/widget.css into the single file public/widget.js.
import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const { outputText } = ts.transpileModule(read("widget/index.ts"), {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, removeComments: true },
});
const css = read("widget/widget.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
const code = outputText.replace(/^export \{\};?\s*$/m, "").replace("__CSS__", () => JSON.stringify(css));

writeFileSync(new URL("../public/widget.js", import.meta.url), `(() => {\n"use strict";\n${code}})();\n`);
console.log(`Built public/widget.js (${(code.length / 1024).toFixed(1)} KB)`);
