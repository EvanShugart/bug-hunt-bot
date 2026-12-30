import { readFile, writeFile } from "node:fs/promises";

const FILE = "data.json";

export function today() {
  2
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
}

export async function loadData() {
  try {
    return JSON.parse(await readFile(FILE, "utf8"));
  } catch {
    return { date: null, puzzle: null, attempts: {} };
  }
}

export async function saveData(data) {
  await writeFile(FILE, JSON.stringify(data, null, 2));
}