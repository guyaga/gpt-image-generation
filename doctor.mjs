#!/usr/bin/env node
// GPT Image Generation - setup check. Prints what is ready and the next step.
// Usage: node ~/.claude/skills/gpt2-image/doctor.mjs [--online]
//   --online  also asks OpenAI whether your key can see GPT Image 2.5 (free call, no image made)

import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);
const isWin = process.platform === "win32";
const online = process.argv.includes("--online");
const ok = (m) => console.log(`  OK    ${m}`);
const no = (m) => console.log(`  --    ${m}`);
const steps = [];

console.log("GPT Image Generation - setup check\n");

const major = Number(process.versions.node.split(".")[0]);
if (major >= 18) ok(`Node ${process.versions.node}`);
else { no(`Node ${process.versions.node} is too old`); steps.push("Install Node 18 or newer from https://nodejs.org"); }

// Route 1: API key
let sdk = false;
try { require.resolve("openai"); sdk = true; ok("openai package installed in the skill folder"); }
catch { no("openai package not installed"); }

const hasKey = Boolean(process.env.OPENAI_API_KEY);
if (hasKey) ok("OPENAI_API_KEY is set");
else no("OPENAI_API_KEY is not set");

let apiReady = hasKey && sdk;
if (apiReady && online) {
  try {
    const res = await fetch("https://api.openai.com/v1/models/gpt-image-2.5-sunburst", {
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    });
    if (res.ok) ok("OpenAI accepts the key and GPT Image 2.5 Sunburst is available");
    else if (res.status === 401) { no("OpenAI refused the key (401)"); apiReady = false; steps.push("Make a new key at https://platform.openai.com/api-keys and set OPENAI_API_KEY again"); }
    else if (res.status === 404 || res.status === 403) { no(`GPT Image 2.5 is not open on this account (${res.status})`); apiReady = false; steps.push("Verify your organization at https://platform.openai.com/settings/organization/general, wait 15 minutes, run this again"); }
    else no(`OpenAI answered ${res.status}; try again later`);
  } catch (e) { no(`Could not reach OpenAI: ${e.message}`); }
}

// Route 2: Codex CLI
const v = spawnSync("codex", ["--version"], { encoding: "utf8", shell: isWin });
const codexInstalled = !v.error && v.status === 0;
let codexReady = false;
if (codexInstalled) {
  ok(`Codex CLI installed (${(v.stdout || "").trim()})`);
  const s = spawnSync("codex", ["login", "status"], { encoding: "utf8", shell: isWin });
  const out = `${s.stdout || ""}${s.stderr || ""}`.trim();
  codexReady = s.status === 0 && /logged in/i.test(out) && !/not logged in/i.test(out);
  if (codexReady) ok(`Codex login: ${out.split("\n")[0]}`);
  else no("Codex CLI is not logged in");
} else no("Codex CLI not installed (optional)");

console.log("\nRoutes:");
console.log(`  API (GPT Image 2.5 Sunburst / Flare / 2.6, pay per image): ${apiReady ? "READY" : "not ready"}`);
console.log(`  Codex (your ChatGPT plan, no API charge):                ${codexReady ? "READY" : "not ready"}`);

if (!sdk) steps.push("Install the SDK once:  npm install --prefix ~/.claude/skills/gpt2-image");
if (!hasKey) steps.push(
  "For the API route: make a key at https://platform.openai.com/api-keys and save it as OPENAI_API_KEY\n" +
  (isWin ? '        Windows:  setx OPENAI_API_KEY "sk-..."   (then open a new terminal)'
         : '        macOS/Linux:  echo \'export OPENAI_API_KEY="sk-..."\' >> ~/.zshrc   (or ~/.bashrc), then open a new terminal'));
if (!codexInstalled) steps.push("Optional, if you pay for ChatGPT: npm i -g @openai/codex   then   codex login   (browser login)");
else if (!codexReady) steps.push("Log in to Codex:  codex login   (opens the browser)");
if (hasKey && sdk && !online) steps.push("Optional: run again with --online to test the key (free, no image made)");

console.log(steps.length ? "\nNext steps:" : "\nAll set. Ask Claude for an image.");
steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));
process.exit(apiReady || codexReady ? 0 : 1);
