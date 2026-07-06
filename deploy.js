#!/usr/bin/env node
/**
 * Manual deploy helper: commits all changes and pushes to GitHub.
 *
 * Usage:
 *   node deploy.js                  # commit message = "Update: <timestamp>"
 *   node deploy.js "your message"   # custom commit message
 */

const { execSync } = require("child_process");

function run(cmd) {
  console.log(`\n$ ${cmd}`);
  return execSync(cmd, { stdio: "inherit" });
}

function runCapture(cmd) {
  return execSync(cmd, { encoding: "utf8" }).trim();
}

const message = process.argv[2] || `Update: ${new Date().toISOString()}`;

const branch = runCapture("git rev-parse --abbrev-ref HEAD");
const status = runCapture("git status --porcelain");

if (!status) {
  console.log("Nothing to commit — working tree is clean.");
  process.exit(0);
}

console.log(`Branch: ${branch}`);
console.log("Changes to be committed:");
console.log(runCapture("git status --short"));

run("git add -A");
run(`git commit -m "${message.replace(/"/g, '\\"')}"`);
run(`git push origin ${branch}`);

console.log("\nDone. Pushed to origin/" + branch);
