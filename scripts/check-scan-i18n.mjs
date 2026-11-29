import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const engine = readFileSync(join(root, "src/lib/scan/engine.ts"), "utf8");
const localize = readFileSync(join(root, "src/lib/scan/localize.ts"), "utf8");

const reasonCodes = new Set();
for (const match of engine.matchAll(/collector\.add\(\s*"([^"]+)"/g)) {
  reasonCodes.add(match[1]);
}

const start = localize.indexOf("function translateReasonText(");
const end = localize.indexOf("function translateCriticalReason(");
if (start < 0 || end <= start) {
  console.error("Could not locate translateReasonText in localize.ts.");
  process.exit(1);
}
const reasonSwitch = localize.slice(start, end);

const translatedCodes = new Set();
for (const match of reasonSwitch.matchAll(/case\s+"([^"]+)":/g)) {
  translatedCodes.add(match[1]);
}

const missing = [...reasonCodes]
  .filter((code) => !translatedCodes.has(code))
  .sort();

if (missing.length > 0) {
  console.error("Missing French translations for scan reason codes:");
  for (const code of missing) {
    console.error(`  - ${code}`);
  }
  process.exit(1);
}

console.log(`Scan reason i18n check passed (${reasonCodes.size} codes).`);
