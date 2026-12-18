import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { RawRecord } from "./types.js";
import { runPipeline } from "./pipeline.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadRawRecords(): RawRecord[] {
  const text = readFileSync(join(__dirname, "raw.json"), "utf-8");
  return JSON.parse(text) as RawRecord[];
}

let cache: ReturnType<typeof runPipeline> | null = null;

export function getPipelineResult() {
  if (!cache) {
    cache = runPipeline(loadRawRecords());
  }
  return cache;
}
