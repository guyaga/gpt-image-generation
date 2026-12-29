#!/usr/bin/env node
// GPT Image Generation runner (skill folder: gpt2-image)
// API route: gpt-image-2.5-sunburst (default), 2.5 flare, 2.6 sunburst/flare via --model
// Codex route: --via codex runs `codex exec` on your ChatGPT login (no API charge)
// Usage:
//   node generate.mjs --prompt "..." [--output out.png] [--size 1024x1024]
//     [--quality high] [--format png] [--compression 80] [--background opaque]
//     [--moderation auto] [--n 1] [--ref path]... [--mask path] [--via api|codex]

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);

let OpenAI, toFile;
function loadOpenAI() {
  try {
    const mod = require("openai");
    OpenAI = mod.default || mod.OpenAI;
    toFile = mod.toFile;
  } catch (e) {
    console.error(
      "Error: the 'openai' package is not installed in the skill folder.\n" +
        "Run once:  npm install --prefix ~/.claude/skills/gpt2-image\n" +
        "Or check everything with:  node ~/.claude/skills/gpt2-image/doctor.mjs"
    );
    process.exit(1);
  }
}

// ---- Codex route ----------------------------------------------------------
const CODEX_MODEL = "gpt-6-astra"; // works on a ChatGPT login (Dec 2026); override with --codex-model
const isWin = process.platform === "win32";

function codexLoggedIn() {
  const r = spawnSync("codex", ["login", "status"], { encoding: "utf8", shell: isWin });
  if (r.error || r.status === null) return { installed: false, loggedIn: false };
  const out = `${r.stdout || ""}${r.stderr || ""}`;
  return { installed: true, loggedIn: r.status === 0 && /logged in/i.test(out) && !/not logged in/i.test(out) };
}

function runCodex(args) {
  const st = codexLoggedIn();
  if (!st.installed) {
    console.error("Error: Codex CLI not found. Install it:  npm i -g @openai/codex   then:  codex login");
    process.exit(1);
  }
  if (!st.loggedIn) {
    console.error("Error: Codex CLI is installed but not logged in. Run:  codex login   (opens the browser)");
    process.exit(1);
  }
  const unsupported = ["mask", "markup", "complexity", "frames", "frameMs", "svgModel"].filter((k) => args[k] !== undefined);
  if (unsupported.length || ["svg", "gif"].includes(args.format) || args.background === "transparent" || (args.n || 1) > 1)
    console.warn("[gpt2-image] note: the Codex route ignores model, mask, markup, svg/gif, transparency and --n. Use the API route for those.");

  const outAbs = path.resolve(args.output || "output.png");
  const workDir = path.dirname(outAbs);
  fs.mkdirSync(workDir, { recursive: true });
  const name = path.basename(outAbs);
  const refsNote = args.refs.length
    ? `Use the attached reference image(s) as described in the brief (image 1 = first attached, and so on).\n`
    : "";
  const sizeNote = args.size && args.size !== "auto" ? `Aspect/size wanted: ${args.size}.\n` : "";
  const brief =
    `Make exactly one image with your built-in image_generation tool.\n` +
    refsNote + sizeNote +
    `Brief:\n${args.prompt}\n\n` +
    `Save the raw generated image as ${name} in the current folder (${workDir}). ` +
    `Do not draw, edit, resize, add text or post-process with Python, PIL, ImageDraw or any other tool. ` +
    `Do not create any other files. When done, reply with the file name only.`;

  const cliArgs = [
    "exec",
    "-m", args.codexModel || CODEX_MODEL,
    "-s", "workspace-write",
    "--skip-git-repo-check",
    "--ephemeral",
    "-C", workDir,
  ];
  for (const r of args.refs) cliArgs.push("-i", path.resolve(r));
  cliArgs.push("-");

  console.log(`[gpt2-image] mode=codex codex-model=${args.codexModel || CODEX_MODEL} refs=${args.refs.length} (ChatGPT plan, no API charge)`);
  const before = fs.existsSync(outAbs) ? fs.statSync(outAbs).mtimeMs : 0;
  const r = spawnSync("codex", cliArgs, { input: brief, encoding: "utf8", shell: isWin, maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000 });
  const ok = fs.existsSync(outAbs) && fs.statSync(outAbs).mtimeMs > before;
  if (!ok) {
    console.error("[gpt2-image] Codex finished without saving the image.");
    const tail = `${r.stdout || ""}\n${r.stderr || ""}`.trim().split("\n").slice(-15).join("\n");
    if (tail) console.error(tail);
    if (/model.*(not supported|refused|does not exist)/i.test(tail))
      console.error(`Try another Codex model with --codex-model (for example gpt-6.3-astra).`);
    process.exit(1);
  }
  console.log(`[gpt2-image] saved: ${outAbs}`);
  console.log("[gpt2-image] cost: $0 API (counts toward your ChatGPT plan's Codex usage)");
}

const MODEL_ALIASES = {
  "2": "gpt-image-2",
  "sunburst": "gpt-image-2.5-sunburst",
  "2.5": "gpt-image-2.5-sunburst",
  "flare": "gpt-image-2.5-flare",
  "2.6": "gpt-image-2.6-sunburst",
  "sunburst-2.6": "gpt-image-2.6-sunburst",
  "flare-2.6": "gpt-image-2.6-flare",
};
let MODEL = "gpt-image-2.5-sunburst";
const is26 = (m) => m.startsWith("gpt-image-2.6");
const is25plus = (m) => m.startsWith("gpt-image-2.5") || is26(m);

// USD per million tokens (OpenAI pricing page, checked 2026-12-20).
const RATES = { textIn: 5, imageIn: 8, imageOut: 30 };
function costOf(usage) {
  if (!usage) return null;
  const d = usage.input_tokens_details || {};
  const text = d.text_tokens ?? usage.input_tokens ?? 0;
  const image = d.image_tokens ?? 0;
  return (text * RATES.textIn + image * RATES.imageIn + (usage.output_tokens || 0) * RATES.imageOut) / 1e6;
}

function parseArgs(argv) {
  const args = { refs: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case "--prompt": args.prompt = next(); break;
      case "--output": args.output = next(); break;
      case "--size": args.size = next(); break;
      case "--quality": args.quality = next(); break;
      case "--format": args.format = next(); break;
      case "--compression": args.compression = Number(next()); break;
      case "--background": args.background = next(); break;
      case "--moderation": args.moderation = next(); break;
      case "--n": args.n = Number(next()); break;
      case "--ref": args.refs.push(next()); break;
      case "--mask": args.mask = next(); break;
      case "--model": args.model = next(); break;
      case "--complexity": args.complexity = next(); break;
      case "--markup": args.markup = next(); break;
      case "--svg-model": args.svgModel = next(); break;
      case "--frames": args.frames = Number(next()); break;
      case "--frame-ms": args.frameMs = Number(next()); break;
      case "--via": args.via = next(); break;
      case "--codex-model": args.codexModel = next(); break;
      case "-h":
      case "--help": args.help = true; break;
      default:
        console.error(`Unknown flag: ${a}`);
        process.exit(1);
    }
  }
  return args;
}

function printHelp() {
  console.log(`gpt2-image — generate and edit images with OpenAI GPT Image

Required:
  --prompt "..."          Text prompt

Optional:
  --model <m>             sunburst (default: gpt-image-2.5-sunburst) | flare (2.5, fast)
                          | 2.6 (gpt-image-2.6-sunburst) | flare-2.6 | 2 (gpt-image-2) | any full model id
  --output <path>         Output file (default: output.png; for n>1: output-1.png, output-2.png, ...)
  --size <WxH>            1024x1024 (default), 1536x1024, 1024x1536, 2048x2048, 3840x2160, 2160x3840, auto
  --quality <q>           low | medium | high | xhigh | max | auto (model default when omitted)
  --format <f>            png (default) | jpeg | webp | svg, gif (2.6 only; gif without --ref)
  --complexity <c>        low | medium | high: planning before drawing (2.6 only)
  --markup <path>         Transparent PNG with a circle/arrow on the first --ref (2.6 only, not with --mask)
  --svg-model <id>        Text model that writes the SVG (default gpt-6.3-astra)
  --frames <n>            GIF frame count (2.6 + --format gif)
  --frame-ms <n>          GIF frame duration in ms (2.6 + --format gif)
  --compression <0-100>   Compression for jpeg/webp
  --background <b>        opaque | auto | transparent (transparent needs 2.5 or 2.6, png/webp/svg)
  --moderation <m>        auto (default) | low
  --n <1-4>               Number of images (default: 1)
  --ref <path>            Reference image (repeatable). Switches to edit mode.
  --mask <path>           Mask PNG with alpha channel. Requires --ref.
  --via <route>           api (default when OPENAI_API_KEY is set) | codex (ChatGPT login, no API charge)
  --codex-model <id>      Codex model for --via codex (default ${CODEX_MODEL})

Check your setup:  node ~/.claude/skills/gpt2-image/doctor.mjs
`);
}

function inferMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return ext === ".jpg" || ext === ".jpeg"
    ? "image/jpeg"
    : ext === ".webp"
    ? "image/webp"
    : "image/png";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || !args.prompt) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  let via = args.via;
  if (via && !["api", "codex"].includes(via)) {
    console.error("Error: --via must be api or codex.");
    process.exit(1);
  }
  if (!via) {
    if (process.env.OPENAI_API_KEY) via = "api";
    else if (codexLoggedIn().loggedIn) {
      via = "codex";
      console.log("[gpt2-image] OPENAI_API_KEY is not set, so this runs through your Codex login.");
    } else {
      console.error(
        "Error: no way to make images yet.\n" +
          "Either set OPENAI_API_KEY (https://platform.openai.com/api-keys),\n" +
          "or install and log in to the Codex CLI:  npm i -g @openai/codex  then  codex login\n" +
          "Check with:  node ~/.claude/skills/gpt2-image/doctor.mjs"
      );
      process.exit(1);
    }
  }
  if (via === "codex") return runCodex(args);
  if (!process.env.OPENAI_API_KEY) {
    console.error("Error: OPENAI_API_KEY is not set. Set it, or use --via codex. Check with doctor.mjs.");
    process.exit(1);
  }
  loadOpenAI();

  if (args.mask && args.refs.length === 0) {
    console.error("Error: --mask requires at least one --ref image.");
    process.exit(1);
  }

  if (args.model) MODEL = MODEL_ALIASES[args.model] || args.model;
  const stop = (msg) => {
    console.error(`Error: ${msg}`);
    process.exit(1);
  };
  const vector = ["svg", "gif"].includes(args.format);
  if (["xhigh", "max"].includes(args.quality) && !is25plus(MODEL))
    stop(`quality '${args.quality}' needs GPT Image 2.5 or 2.6.`);
  if (args.background === "transparent" && !is25plus(MODEL))
    stop("transparent backgrounds need GPT Image 2.5 or 2.6.");
  if (args.background === "transparent" && args.format === "jpeg")
    stop("jpeg cannot be transparent. Use png or webp.");
  if ((args.complexity || args.markup || vector) && !is26(MODEL))
    stop("--complexity, --markup, svg and gif need --model 2.6.");
  if (args.format === "gif" && args.refs.length) stop("gif works for new images only, not with --ref.");
  if (args.format === "svg" && args.n > 1) stop("svg returns one image per call. Drop --n.");
  if (args.markup && (args.mask || !args.refs.length))
    stop("--markup needs a --ref image and cannot be combined with --mask.");
  if ((args.frames || args.frameMs) && args.format !== "gif") stop("--frames and --frame-ms need --format gif.");

  const client = new OpenAI({ timeout: 600000, maxRetries: 2 });
  const isEdit = args.refs.length > 0;

  const common = {
    model: MODEL,
    prompt: args.prompt,
    ...(args.size ? { size: args.size } : {}),
    ...(args.quality ? { quality: args.quality } : {}),
    ...(args.format ? { output_format: args.format } : {}),
    ...(Number.isFinite(args.compression)
      ? { output_compression: args.compression }
      : {}),
    ...(args.background ? { background: args.background } : {}),
    ...(args.moderation ? { moderation: args.moderation } : {}),
    ...(args.n ? { n: args.n } : {}),
    ...(args.complexity ? { complexity: args.complexity } : {}),
    ...(args.format === "svg" ? { svg: { model: args.svgModel || "gpt-6.3-astra" } } : {}),
    ...(args.frames ? { frame_count: args.frames } : {}),
    ...(args.frameMs ? { frame_duration_ms: args.frameMs } : {}),
  };

  console.log(
    `[gpt2-image] mode=${isEdit ? "edit" : "generate"} model=${MODEL} ` +
      `size=${args.size || "auto"} quality=${args.quality || "auto"}` +
      (args.refs.length ? ` refs=${args.refs.length}` : "") +
      (args.mask ? " mask=yes" : "")
  );

  let result;
  if (isEdit) {
    const images = await Promise.all(
      args.refs.map(async (p) =>
        toFile(fs.createReadStream(p), path.basename(p), { type: inferMime(p) })
      )
    );
    const editParams = { ...common, image: images };
    if (args.mask) {
      editParams.mask = await toFile(
        fs.createReadStream(args.mask),
        path.basename(args.mask),
        { type: inferMime(args.mask) }
      );
    }
    if (args.markup) {
      editParams.markup = await toFile(
        fs.createReadStream(args.markup),
        path.basename(args.markup),
        { type: "image/png" }
      );
    }
    result = await client.images.edit(editParams);
  } else {
    result = await client.images.generate(common);
  }

  const outBase = args.output || `output.${args.format === "jpeg" ? "jpg" : args.format || "png"}`;
  const ext = path.extname(outBase) || ".png";
  const stem = outBase.slice(0, outBase.length - ext.length);
  const items = result.data || [];

  if (items.length === 0) {
    console.error("No image data returned.");
    process.exit(1);
  }

  const written = [];
  items.forEach((item, idx) => {
    const b64 = item.b64_json;
    if (!b64) {
      console.error(`Image ${idx} missing b64_json; skipping.`);
      return;
    }
    const filePath =
      items.length === 1 ? outBase : `${stem}-${idx + 1}${ext}`;
    fs.writeFileSync(filePath, Buffer.from(b64, "base64"));
    written.push(filePath);
  });

  console.log(`[gpt2-image] saved: ${written.join(", ")}`);
  const cost = costOf(result.usage);
  if (cost !== null) console.log(`[gpt2-image] cost: ~$${cost.toFixed(4)}${args.format === "svg" ? " + the SVG writing model" : ""}`);
}

main().catch((err) => {
  console.error("[gpt2-image] error:", err?.message || err);
  if (err?.response?.data) console.error(err.response.data);
  if (/insufficient_quota|billing|exceeded your current quota/i.test(`${err?.code} ${err?.message}`))
    console.error("[gpt2-image] No API credit left. Add credit at https://platform.openai.com/settings/organization/billing, or run again with --via codex.");
  if (/must be verified|organization.*verif/i.test(`${err?.message}`))
    console.error("[gpt2-image] Verify your organization at https://platform.openai.com/settings/organization/general (takes up to 15 minutes), or run again with --via codex.");
  if (/401|invalid api key|incorrect api key/i.test(`${err?.status} ${err?.message}`))
    console.error("[gpt2-image] The API key was refused. Make a new one at https://platform.openai.com/api-keys and set OPENAI_API_KEY again.");
  process.exit(1);
});
