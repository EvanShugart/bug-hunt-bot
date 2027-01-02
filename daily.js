import { readFile, writeFile } from "node:fs/promises";
import { generatePuzzle } from "./generatePuzzle.js";
import { checkPuzzle } from "./checkPuzzle.js";

const FILE = "data.json";
const topics = [
  "a loop that runs one time too many or too few",
  "a missing return",
  "adding a number to a string",
  "sorting numbers",
  "two variables pointing to the same array",
  "two variables pointing to the same object",
  "= used instead of === in an if",
  "&& and || mixed up",
  "the wrong array index",
  "a misspelled object property",
  "map and forEach mixed up",
  "a filter condition that is backwards",
  "reduce with the wrong starting value",
  "a variable reset inside a loop",
  "returning too early from a loop",
  "slice and splice mixed up",
  "a string method whose result isn't saved",
  "the order of if/else conditions",
  "order of operations in math",
  "a switch missing a break",
];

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

async function makeGoodPuzzle(recent) {
  // Only keep topics that weren't used recently
  const unused = topics.filter((t) => !recent.some((p) => p.topic === t));

  for (let tries = 1; tries <= 5; tries++) {
    const topic = unused[Math.floor(Math.random() * unused.length)];
    const puzzle = await generatePuzzle(topic, recent);

    if (await checkPuzzle(puzzle)) {
      return { ...puzzle, topic };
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
  const recent = data.recent ?? [];
  const puzzle = await makeGoodPuzzle(recent);
  await saveData({
    date: today(),
    puzzle,
    attempts: {},
    scores: data.scores ?? {},
    recent: [...recent, { topic: puzzle.topic, goal: puzzle.goal }].slice(-14),
  });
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
