import { readFile, writeFile } from "node:fs/promises";
import { generatePuzzle } from "./generatePuzzle.js";
import { checkPuzzle } from "./checkPuzzle.js";

const FILE = "data.json";
const topics = ["loops", "arrays", "functions", "objects"];

export function today() {
  // Gives "2026-12-29", and changes at midnight Texas time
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

async function makeGoodPuzzle() {
  for (let tries = 1; tries <= 5; tries++) {
    const topic = topics[Math.floor(Math.random() * topics.length)];
    const puzzle = await generatePuzzle(topic);

    if (await checkPuzzle(puzzle)) {
      return puzzle;
    }
    console.log("Bad puzzle, trying again...");
  }
  throw new Error("Couldn't make a good puzzle");
}

export async function getDailyPuzzle() {
  const data = await loadData();

  // Already made one today, so use it
  if (data.date === today()) {
    return data.puzzle;
  }

  // New day: make a puzzle, clear the attempts, keep the scores
  const puzzle = await makeGoodPuzzle();
  await saveData({ date: today(), puzzle, attempts: {}, scores: data.scores ?? {} });
  return puzzle;
}

export async function hasPlayed(userId) {
  const data = await loadData();
  return data.attempts[userId] !== undefined;
}

export async function saveAttempt(guildId, userId, correct) {
  const data = await loadData();
  data.attempts[userId] = correct;

  if (correct) {
    data.scores ??= {};
    data.scores[guildId] ??= {};
    const oldScore = data.scores[guildId][userId] ?? 0;
    data.scores[guildId][userId] = oldScore+1;
  }

  await saveData(data);
}

export async function getLeaderboard(guildId) {
  const data = await loadData();
  const scores = data.scores?.[guildId] ?? {};
  return Object.entries(scores)
    .sort((a, b) => b[1] - a[1]) // highest score first
    .slice(0, 10);               // top 10
}

// DEBUG: delete later
export async function resetAttempts() {
  const data = await loadData();
  data.attempts = {};
  await saveData(data);
}

// DEBUG: delete later
export async function resetLeaderboard(guildId) {
  const data = await loadData();
  data.scores ??= {};
  data.scores[guildId] = {};
  await saveData(data);
}
