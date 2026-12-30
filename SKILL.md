---
name: gpt2-image
description: GPT Image Generation - make and edit images with OpenAI's newest GPT Image models. GPT Image 2.5 Sunburst by default, 2.5 Flare for fast drafts, GPT Image 2.6 for SVG logos, short GIF loops and circle-to-edit. Text-to-image, edits with up to several reference images, masked inpainting, transparent backgrounds, sizes up to 4K. Runs on an OpenAI API key, or free on a ChatGPT plan through the Codex CLI. Use when the user wants an image from OpenAI, ChatGPT or GPT Image, says "gpt image", "gpt 2.5", "gpt 2.6", "sunburst", "flare", "gpt2 image", wants an SVG logo or a GIF from a prompt, or when another skill calls gpt2-image.
allowed-tools: Read, Write, Edit, Bash, Glob
---

# GPT Image Generation

The folder is called `gpt2-image` because other skills (Podium, the landing page builder and more) call it by that name. Keep the name; the models inside are current.

## Which model

| `--model` | Model | Use it for |
|---|---|---|
| `sunburst` (default) | `gpt-image-2.5-sunburst` | Everything, above all faces, edits, references and text |
| `flare` | `gpt-image-2.5-flare` | Fast drafts and many variations |
| `2.6` | `gpt-image-2.6-sunburst` | SVG logos, short looping GIFs, edits marked with a circle or arrow, or when the user asks for 2.6 |
| `flare-2.6` | `gpt-image-2.6-flare` | Fast 2.6 drafts |
| `2` | `gpt-image-2` | Only to match older work |

Keep Sunburst 2.5 as the default for photos and general work; reach for 2.6 when its extra features are needed.

## Two routes: API key or Codex

Run the setup check first when you are not sure what the user has:

```bash
node ~/.claude/skills/gpt2-image/doctor.mjs           # what is installed, and the next step
node ~/.claude/skills/gpt2-image/doctor.mjs --online  # also tests the key (free, no image)
```

1. **API (`--via api`, default when `OPENAI_API_KEY` is set).** All models and features below. Pay per image; the runner prints the cost of every call.
2. **Codex (`--via codex`, used automatically when there is no key but Codex is logged in).** Runs `codex exec` on the user's ChatGPT plan, so there is no API charge. You can't pick the image model, and masks, SVG, GIF, transparency and `--n` are API-only. The runner sets the Codex model explicitly (`-m gpt-6-astra`; change it with `--codex-model`), runs Codex in a workspace-write sandbox in the output folder, and tells it to make one `image_generation` call and save the raw image without Python or PIL (otherwise it may add Arial text on top). Describe the fonts you want in the prompt. About 40 s an image.

```bash
node ~/.claude/skills/gpt2-image/generate.mjs --via codex \
  --prompt "A photorealistic beige coffee mug on a wooden table, soft morning light" \
  --ref style.png --output mug.png
```

If the API answers "no credit", "insufficient_quota" or "organization must be verified", tell the user and offer `--via codex` when doctor shows Codex READY.

## Only on 2.6

- `--complexity low|medium|high`: how much it plans before drawing (default high, no extra fee). Use `low` for changing one detail, `high` for open briefs and dense layouts.
- `--format svg`: an editable vector logo or icon, one per call, from a prompt or from a `--ref` picture. `--background transparent` works. A text model writes the paths (`--svg-model`, default `gpt-6.3-astra`) and is billed on top, so the printed cost is only part of it.
- `--format gif --frames 9 --frame-ms 200`: a short loop. Describe a starting pose to return to and keep the camera still.
- `--markup overlay.png`: a transparent PNG, same size as the first `--ref`, with a circle or arrow on the thing to change. Say "remove the red circle from the finished image". It can't be combined with `--mask`.

## Setup

`doctor.mjs` prints the exact next step. In short:

- **SDK (once):** `npm install --prefix ~/.claude/skills/gpt2-image`
- **API key:** create one at https://platform.openai.com/api-keys and save it as the `OPENAI_API_KEY` environment variable (Windows: `setx OPENAI_API_KEY "sk-..."`; macOS/Linux: add `export OPENAI_API_KEY="sk-..."` to `~/.zshrc` or `~/.bashrc`). Open a new terminal afterwards. Never write the key into a file in a project.
- **Organization verification:** OpenAI may refuse GPT Image until the organization is verified at https://platform.openai.com/settings/organization/general (up to 15 minutes to take effect).
- **Codex (optional, ChatGPT plan):** `npm i -g @openai/codex`, then `codex login` (browser).

## Quick Start — Generate

```bash
node ~/.claude/skills/gpt2-image/generate.mjs \
  --prompt "A photorealistic beige coffee mug on a wooden table, soft morning light" \
  --size 1024x1024 \
  --quality high \
  --output mug.png
```

## Quick Start — Edit with reference images

Pass one or more `--ref` flags. The model uses these as input references.

```bash
node ~/.claude/skills/gpt2-image/generate.mjs \
  --prompt "Gift basket on white background labeled 'Relax & Unwind' with ribbon, containing all items in the references" \
  --ref body-lotion.png \
  --ref bath-bomb.png \
  --ref incense-kit.png \
  --ref soap.png \
  --size 1024x1024 \
  --quality high \
  --output basket.png
```

## Quick Start — Masked inpainting

Mask must be the same size/format as the first `--ref` image and include an alpha channel where transparent pixels mark the area to replace.

```bash
node ~/.claude/skills/gpt2-image/generate.mjs \
  --prompt "A sunlit indoor lounge area with a pool containing a flamingo" \
  --ref sunlit_lounge.png \
  --mask mask.png \
  --output lounge.png
```

## CLI Flags

| Flag              | Values / Example                                 | Default         | Notes |
|-------------------|--------------------------------------------------|-----------------|-------|
| `--prompt`        | quoted string                                    | (required)      | |
| `--output`        | path                                             | `output.png`    | For `n>1`, files become `output-1.png`, `output-2.png`, … |
| `--size`          | `1024x1024`, `1536x1024`, `1024x1536`, `2048x2048`, `2560x1440`, `3840x2160`, `2160x3840`, `auto` | `1024x1024` | Both edges must be multiples of 16, max edge 3840, ratio ≤ 3:1, pixels between 655,360 and 8,294,400. `2560x1440` = 2K (upper reliability boundary). Above 2K (`3,686,400` px) is experimental. |
| `--quality`       | `low`, `medium`, `high`, `xhigh`, `max`, `auto`  | model's choice  | `low` for drafts, `medium` or `high` for finals and small text. `xhigh` and `max` cost more; use them when `high` falls short. |
| `--format`        | `png`, `jpeg`, `webp` (+ `svg`, `gif` on 2.6)    | `png`           | `jpeg` is faster than `png` |
| `--compression`   | `0`–`100`                                        | —               | Only for `jpeg` / `webp` |
| `--background`    | `opaque`, `auto`, `transparent`                  | —               | `transparent` works on 2.5 and 2.6 with png, webp or svg |
| `--moderation`    | `auto`, `low`                                    | `auto`          | `low` = less restrictive |
| `--n`             | `1`–`4`                                          | `1`             | |
| `--ref`           | path (repeatable)                                | —               | Switches to edit mode. Triggers high-fidelity image input (higher token cost). |
| `--mask`          | path                                             | —               | Requires at least one `--ref`. PNG with alpha channel; transparent = area to replace. |
| `--model`         | `sunburst`, `flare`, `2.6`, `flare-2.6`, `2`, or a full model id | `sunburst` | API route only |
| `--via`           | `api`, `codex`                                   | `api` if a key is set, else `codex` | See "Two routes" |
| `--codex-model`   | Codex model id                                   | `gpt-6-astra`   | Codex route only |

## Size Constraints

- Max edge ≤ **3840 px**
- Both edges must be **multiples of 16**
- Long-edge : short-edge ratio ≤ **3:1**
- Total pixels between **655,360** and **8,294,400**

If you need custom sizes, validate against all four constraints before passing.

## Prompting Fundamentals

Distilled from OpenAI's image prompting guide (checked 2026-12-20).

**Structure:** Write prompts in a consistent order — `scene/background → subject → key details → constraints → intended use`. State the use case ("ad", "UI mock", "infographic", "slide") so the model picks the right level of polish.

**Photorealism:** Include the literal word **"photorealistic"** to engage the photorealistic mode. Phrases that help: "real photograph", "taken on a real camera", "iPhone photo", "35mm film". Describe the *medium* (photo / watercolor / 3D render) and add targeted quality levers (*film grain*, *textured brushstrokes*, *macro detail*) when needed. Avoid "studio polish" / "staged" words when you want natural shots.

**Text in images:** Put literal copy in **"quotes"** or **ALL CAPS**. State typography explicitly: font style, size, color, placement. Demand **verbatim rendering, no extra characters**. For uncommon words / brand names, spell them out letter-by-letter. Use `quality=medium` or `high` for small or dense text.

**Composition:** Specify framing (close-up / wide / top-down), perspective (eye-level / low-angle), and lighting (soft diffuse / golden hour / high-contrast). If layout matters, call out placement: "logo top-right", "subject centered with negative space on left".

**People:** Describe scale, body framing, gaze, and interaction with objects. "Full body visible, feet included", "looking down at the book, not at the camera", "hands naturally gripping the handlebars". Helps body proportion and gaze.

**Edits — state invariants + exclusions:**
- Format: **"change only X"** + **"keep everything else the same"**
- Repeat the preserve list on each iteration (prevents drift)
- Include: "do not change face, identity, body shape, pose, hair, expression, background, camera angle, framing, saturation, contrast, layout, labels, arrows, surrounding objects"
- Add "no watermarks, no extra text, no logos/trademarks" when applicable

**Multi-image inputs:** Reference each image by **index + description**. "Image 1: product photo. Image 2: style reference. Apply Image 2's style to Image 1." When compositing: "Put the bird from Image 1 onto the elephant in Image 2, match lighting and perspective."

**Latency vs fidelity:** Start at `quality=low` — often sufficient. Go to `medium` / `high` only for dense/small text, close-up portraits, identity-sensitive edits, or high-resolution outputs.

**Iterate, don't overload:** Start with a clean base prompt, refine with small single-change follow-ups ("warmer lighting", "remove the extra tree", "restore the original background"). Use references like "same style as before" but re-specify critical details when they drift.

## Common Patterns

| Use case | Size | Quality | Key prompt phrases |
|---|---|---|---|
| **Infographic (dense text)** | `1024x1536` | `medium`+ (high for small text) | Labeled sections, explicit typography, "clean classroom handout look" |
| **Translation edit** | same as source | `medium` | "Translate text to X. **Do not change any other aspect of the image.**" |
| **Photorealistic portrait / scene** | `1024x1536` | `high` | "photorealistic", "35mm film", "natural lighting", real texture cues (pores, wear, grain) |
| **Logo generation** | `1024x1024` | `medium` | "original, non-infringing", "flat design, strong silhouette, balanced negative space", `n=4` for variations |
| **Ad / campaign creative** | `1024x1536` | `medium`+ | Written like a creative brief: brand, audience, concept, copy in quotes |
| **Comic strip / multi-panel** | `1024x1536` | `medium` | "N equal-sized panels. Panel 1: … Panel 2: …" — one clear beat per panel |
| **UI mockup** | `1024x1536` | `medium` | Describe as if it exists, not concept art. Mention real elements, spacing, hierarchy |
| **Scientific / educational diagram** | `1536x1024` | `high` | List required components explicitly + what to exclude. "Clean classroom handout, flat icons, clear labels" |
| **Pitch-deck slide** | `1536x1024` or `1536x864` | `high` | Provide real numbers/labels inline. "Looks like a Series A deck, Inter typography, clean data hierarchy" |
| **Style transfer edit** | matches input | `medium` | "Use the same style from the input image. Generate [new subject]." Lock style cues, change subject |
| **Virtual try-on edit** | `1024x1536` | `medium`+ | "Do not change face, body, pose, identity. Replace only clothing. Realistic fabric, match lighting." |
| **Sketch → render** | matches input | `medium` | "Preserve layout, proportions, perspective. Add realistic materials and lighting. Do not add new elements or text." |
| **Product mockup (clean bg)** | `1024x1536` | `medium` | `--background opaque`, "crisp silhouette, no halos/fringing, preserve label legibility, subtle contact shadow" |
| **Billboard / in-image marketing text** | `1024x1536` | `medium`+ | Copy in quotes: "EXACT, verbatim, no extra characters". Specify font, placement, legibility |
| **Lighting / weather transform** | matches input | `medium` | Change only environmental conditions. "Preserve identity, geometry, camera angle, object placement" |
| **Object removal** | matches input | `medium` | "Remove X. **Do not change anything else.**" |
| **Insert person into scene** | `1024x1536` | `medium`+ | "Grounded, photographic look, no cinematic grading." Lock face/identity |
| **Compositing (multi-image)** | `1024x1536` | `medium` | Reference by index, specify what transplants where, "match lighting, perspective, scale, shadows" |

## Important Notes

- **Transparent backgrounds** work on 2.5 and 2.6: `--background transparent`. Check the alpha channel before using the file.
- **References** are always read in high fidelity. Never send `input_fidelity`; the API rejects it. Each reference adds input cost.
- **If part of an image must stay pixel-identical**, paste the approved edit back into the original. A model edit can shift details elsewhere.
- **Change one setting at a time** when tuning: quality or complexity or the prompt.
- **Latency**: complex prompts can take up to ~2 minutes. Very long prompts at `quality=high` sometimes silently error — fall back to `quality=medium` with a tightened prompt.
- **Revised prompt**: Image API returns the generated image only; use the Responses API if you need the model's revised prompt (not covered by this skill's runner).

## Pricing

Billed by tokens: $5 per million text tokens in, $8 per million image tokens in, $30 per million image tokens out (OpenAI pricing, checked 2026-12-20). The runner prints the cost after each call. Larger sizes, higher quality and more references cost more.

## Troubleshooting

- **Not sure what is set up** → `node ~/.claude/skills/gpt2-image/doctor.mjs`.
- **"No API credit left" / insufficient_quota** → add credit, or run with `--via codex`.
- **Codex "model not supported"** → try `--codex-model gpt-6.3-astra` (API-key logins) or update Codex (`npm i -g @openai/codex`).
- **"Organization must be verified"** → complete API Organization Verification at https://platform.openai.com/settings/organization/general and try again. Can take up to 15 minutes to activate.
- **"Connection error" on long prompts** → reduce prompt length or drop from `high` to `medium` quality. Very dense instructions can time out at high quality.
- **"Invalid size"** → check the four size constraints above.
- **"Cannot find module 'openai'"** → run `npm install --prefix ~/.claude/skills/gpt2-image`, or run `doctor.mjs`.
- **Mask has no effect** → confirm the mask PNG has an alpha channel (not a plain black/white PNG).

Part of Sparta by Guyaga (https://guyaga.club). If you copy or adapt this skill, keep this credit.
