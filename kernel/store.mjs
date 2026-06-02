// store.mjs — JSONL read/write for prediction cards.
// evidence_store/cards/<date>.jsonl — one JSON object per line.

import { readdir, readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, join, dirname } from "node:path";
import { brierScore, logLoss } from "./brier.mjs";

// Store location is repo-local by default so this kernel is self-contained.
// Override with PREDICTION_STORE_DIR to point at a shared evidence store.
const KERNEL_DIR = dirname(fileURLToPath(import.meta.url));
const CARDS_DIR =
  process.env.PREDICTION_STORE_DIR ||
  resolve(KERNEL_DIR, "..", "evidence_store", "cards");

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

async function ensureCardsDir() {
  await mkdir(CARDS_DIR, { recursive: true });
}

/**
 * Read every *.jsonl under CARDS_DIR, filter kind === "prediction".
 * @returns {Promise<object[]>}
 */
export async function loadPredictions() {
  await ensureCardsDir();
  let files;
  try {
    files = await readdir(CARDS_DIR);
  } catch {
    return [];
  }
  const jsonlFiles = files.filter(f => f.endsWith(".jsonl")).sort();
  const all = [];
  for (const file of jsonlFiles) {
    const text = await readFile(join(CARDS_DIR, file), "utf8").catch(() => "");
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const card = JSON.parse(trimmed);
        if (card.kind === "prediction") all.push(card);
      } catch {
        // Skip malformed lines — append-only guarantees this shouldn't happen.
      }
    }
  }
  return all;
}

/**
 * Append a prediction card to today's JSONL file.
 * @param {object} card
 */
export async function savePrediction(card) {
  await ensureCardsDir();
  const file = join(CARDS_DIR, `${todayUtc()}.jsonl`);
  await writeFile(file, JSON.stringify(card) + "\n", { flag: "a", encoding: "utf8" });
  return card;
}

/**
 * Find a card by id across all JSONL files, set its outcome, compute Brier + logLoss,
 * rewrite the file with the updated card in place, and return the updated card.
 *
 * Resolution is idempotent: resolving an already-resolved card updates its scores.
 *
 * @param {string} card_id
 * @param {0|1} outcome
 * @returns {Promise<object>}
 */
export async function resolveOutcome(card_id, outcome) {
  await ensureCardsDir();
  let files;
  try {
    files = await readdir(CARDS_DIR);
  } catch {
    throw new Error("cards dir unreadable");
  }
  const jsonlFiles = files.filter(f => f.endsWith(".jsonl")).sort();

  for (const file of jsonlFiles) {
    const path = join(CARDS_DIR, file);
    const text = await readFile(path, "utf8").catch(() => "");
    const lines = text.split("\n");
    let found = false;
    let updated = null;

    const newLines = lines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      let card;
      try { card = JSON.parse(trimmed); } catch { return line; }
      if (card.card_id !== card_id) return line;
      found = true;
      const predicted = card.currentProbability ?? card.priorProbability ?? 0.5;
      card.outcome    = outcome;
      card.brierScore = brierScore(predicted, outcome);
      card.logLoss    = logLoss(predicted, outcome);
      card.resolved_at = new Date().toISOString();
      updated = card;
      return JSON.stringify(card);
    });

    if (found) {
      await writeFile(path, newLines.join("\n"), "utf8");
      return updated;
    }
  }

  throw new Error(`card_id not found: ${card_id}`);
}

/**
 * Update an open prediction's currentProbability and append a revision entry.
 * Refuses to update resolved predictions (outcome != null).
 *
 * @param {string} card_id
 * @param {{currentProbability:number, revision:{at:string,currentProbability:number,reason:string|null}}} patch
 * @returns {Promise<object>}
 */
export async function updatePrediction(card_id, patch) {
  await ensureCardsDir();
  let files;
  try { files = await readdir(CARDS_DIR); } catch { throw new Error("cards dir unreadable"); }
  const jsonlFiles = files.filter(f => f.endsWith(".jsonl")).sort();

  for (const file of jsonlFiles) {
    const path = join(CARDS_DIR, file);
    const text = await readFile(path, "utf8").catch(() => "");
    const lines = text.split("\n");
    let found = false;
    let updated = null;

    const newLines = lines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      let card;
      try { card = JSON.parse(trimmed); } catch { return line; }
      if (card.card_id !== card_id) return line;
      if (card.outcome !== null && card.outcome !== undefined) {
        throw new Error("cannot update resolved prediction");
      }
      found = true;
      card.currentProbability = patch.currentProbability;
      card.revisions = Array.isArray(card.revisions) ? card.revisions : [];
      card.revisions.push(patch.revision);
      card.updated_at = new Date().toISOString();
      updated = card;
      return JSON.stringify(card);
    });

    if (found) {
      await writeFile(path, newLines.join("\n"), "utf8");
      return updated;
    }
  }
  throw new Error(`card_id not found: ${card_id}`);
}
