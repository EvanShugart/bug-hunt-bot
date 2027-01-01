import { execFile } from "node:child_process";

// Runs code in a separate, locked-down program and returns what it printed.
// Returns null if the code crashed or took longer than 2 seconds.
function runCode(code) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      ["--permission", "-e", code],
      { timeout: 2000, killSignal: "SIGKILL", env: {}, maxBuffer: 10_000 },
      (error, output) => resolve(error ? null : output.trim())
    );
  });
}

export async function checkPuzzle(puzzle) {
  const brokenOutput = await runCode(puzzle.code);
  const fixedOutput = await runCode(puzzle.fixedCode);

  return (
    brokenOutput === puzzle.actual.trim() &&
    fixedOutput === puzzle.expected.trim() &&
    brokenOutput !== fixedOutput
  );
}