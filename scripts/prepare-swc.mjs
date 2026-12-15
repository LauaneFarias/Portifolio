import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const source = dirname(require.resolve("@next/swc-wasm-nodejs"));
const nextRoot = dirname(require.resolve("next/package.json"));
// Next looks here when the build host cannot load its native SWC binary.
const fallback = join(nextRoot, "wasm", "@next", "swc-wasm-nodejs");
mkdirSync(fallback, { recursive: true });
for (const file of ["wasm.js", "wasm_bg.wasm", "package.json"]) {
  copyFileSync(join(source, file), join(fallback, file));
}
