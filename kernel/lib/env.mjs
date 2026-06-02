// env.mjs — Zero-dep, self-contained env loader for the standalone kernel.
// Vendored from phronema audit-policy so the kernel has no monorepo dependency.
// Best-effort: reads ~/.hermes/.env then ./.env into process.env (later wins).
// No API keys are required for the local JSONL prediction backends.
// Doctrine: secrets are never logged.

import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

function parseEnv(text) {
  const out = {};
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) out[key] = val;
  }
  return out;
}

export async function loadEnv() {
  const sources = [join(homedir(), ".hermes", ".env"), join(process.cwd(), ".env")];
  for (const path of sources) {
    try {
      const text = await readFile(path, "utf8");
      const vars = parseEnv(text);
      for (const [k, v] of Object.entries(vars)) {
        if (process.env[k] === undefined) process.env[k] = v;
      }
    } catch {
      // Missing file is fine — local JSONL backends need no keys.
    }
  }
  return process.env;
}
