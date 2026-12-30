# GPT Image Generation

Make and edit images with OpenAI's newest GPT Image models, straight from Claude Code.

![Cover](cover.jpg)

## At a glance

- **What it makes:** images saved to your folder (PNG, JPG or WEBP, transparent cut-outs, and with GPT Image 2.6 also SVG logos and GIF loops), from a prompt or edited from your own pictures.
- **Good for:** product photos placed in a new scene with the label kept intact; posters, ads and UI mock-ups; editable SVG logos; fast cheap drafts before a high-quality final.
- **Models and tools:** OpenAI GPT Image 2.5 Sunburst (default), 2.5 Flare (fast drafts) and GPT Image 2.6 (SVG, GIF, markup edits) through the API. Optional: the Codex CLI route on a ChatGPT plan (no model choice; masks, SVG, GIF and transparency are API-only).
- **What you need:** Node 18+ and `npm install` in the skill folder. Then either an OpenAI API key (`OPENAI_API_KEY`, with a little credit; OpenAI may ask you to verify your organization once), or the Codex CLI logged in with ChatGPT: `npm i -g @openai/codex`, then `codex login`. `node doctor.mjs` shows which route is ready.
- **Cost:** in our tests about $0.007 for a Flare draft and about $0.015 for a Sunburst medium image; high quality and 4K cost more. The skill prints the cost of every image. The Codex route has no API charge (it uses your ChatGPT plan's allowance).
- **Time:** usually under a minute; complex prompts can take up to about 2 minutes.
- **Works with:** nano-banano-pro (the Nano Banana 3 image skill), podium, landing-page-builder, comics-maker, brand-kit.
- **Install:** Members: copy the install prompt from the skill's page at guyaga.club. Or by hand: `git clone https://github.com/guyaga/gpt-image-generation ~/.claude/skills/gpt2-image`

## What it makes

- Images from a prompt: photos, posters, ads, infographics, UI mock-ups, comics.
- Edits: change one thing in a photo, combine several reference images, fill a masked area.
- Transparent PNG cut-outs, sizes up to 4K.
- With GPT Image 2.6: editable **SVG logos**, short **GIF loops**, and edits you mark with a circle or arrow.

Models: **GPT Image 2.5 Sunburst** (default, best quality), **2.5 Flare** (fast drafts) and **GPT Image 2.6** (SVG, GIF, markup edits).

## What you need

Pick one route (you can have both):

| Route | You need | Cost |
|---|---|---|
| **API** (all models and features) | An OpenAI API key with a little credit. OpenAI may ask you to verify your organization once. | Pay per image. In our tests: Flare draft about $0.007, Sunburst medium about $0.015. High quality and 4K cost more. The skill prints the cost of every image. |
| **Codex** (if you pay for ChatGPT) | The Codex CLI, logged in with your ChatGPT account | No API charge. It uses your ChatGPT plan's Codex allowance. You can't pick the model, and masks, SVG, GIF and transparency are API-only. |

Plus Node 18 or newer and Claude Code.

## Install

Paste this into Claude Code:

```
Install the GPT Image Generation skill: clone https://github.com/guyaga/gpt-image-generation into ~/.claude/skills/gpt2-image (keep that folder name exactly), then run `npm install --prefix ~/.claude/skills/gpt2-image`. Then run `node ~/.claude/skills/gpt2-image/doctor.mjs` and walk me through every "Next steps" line it prints, one at a time. If I want the API route, ask me for my OpenAI API key and save it as a permanent OPENAI_API_KEY environment variable (setx on Windows, my shell profile on macOS/Linux), never in a file in a project. If I have ChatGPT and want the Codex route, help me run `npm i -g @openai/codex` and `codex login`. When doctor shows a route READY, make a test image: a photorealistic beige coffee mug on a wooden table, soft morning light, saved as test-mug.png, and show it to me.
```

### Doing it by hand

1. **Get the files:** `git clone https://github.com/guyaga/gpt-image-generation ~/.claude/skills/gpt2-image`, then `npm install --prefix ~/.claude/skills/gpt2-image`.
2. **API route:** make a key at https://platform.openai.com/api-keys. Save it:
   - Windows: `setx OPENAI_API_KEY "sk-..."`, then open a new terminal.
   - macOS/Linux: add `export OPENAI_API_KEY="sk-..."` to `~/.zshrc` or `~/.bashrc`, then open a new terminal.
   - If OpenAI says "organization must be verified", verify at https://platform.openai.com/settings/organization/general and wait up to 15 minutes.
3. **Codex route (optional):** `npm i -g @openai/codex`, then `codex login` (opens the browser; sign in with ChatGPT).
4. **Check:** `node ~/.claude/skills/gpt2-image/doctor.mjs` (add `--online` to test the key; free, no image made).

### Already installed the old "gpt2-image" bonus?

Nothing to redo. Run `git -C ~/.claude/skills/gpt2-image pull` and `npm install --prefix ~/.claude/skills/gpt2-image`. The folder name stays `gpt2-image`, because other skills (Podium, the landing page builder) call it by that name.

## First requests to try

- "Make a photorealistic image of a ceramic coffee mug on a café table, morning light."
- "Make 4 fast Flare drafts of a poster for a jazz night, then redo the best one in Sunburst at high quality."
- "Take product.png and put it on a marble counter with soft window light. Keep the label exactly as it is."
- "Make an SVG logo for a bakery called Crumb, with GPT Image 2.6, transparent background."
- "Make a 9-frame GIF of a paper boat bobbing on water, with GPT Image 2.6."
- "Use Codex to make a flat illustration of a red kite over green hills." (Codex route)

## Command line

Claude runs this for you, but you can too:

```bash
# Default: GPT Image 2.5 Sunburst through the API
node ~/.claude/skills/gpt2-image/generate.mjs --prompt "A beige coffee mug on a wooden table" --quality medium --output mug.png

# Fast draft
node ~/.claude/skills/gpt2-image/generate.mjs --model flare --quality low --prompt "..." --output draft.png

# Edit with references, or a mask
node ~/.claude/skills/gpt2-image/generate.mjs --prompt "Put the product from image 1 on a marble counter" --ref product.png --output scene.png
node ~/.claude/skills/gpt2-image/generate.mjs --prompt "A flamingo float in the pool" --ref pool.png --mask mask.png --output pool2.png

# GPT Image 2.6: SVG logo, GIF loop
node ~/.claude/skills/gpt2-image/generate.mjs --model 2.6 --format svg --background transparent --prompt "Bakery logo, a croissant mark" --output logo.svg
node ~/.claude/skills/gpt2-image/generate.mjs --model 2.6 --format gif --frames 9 --frame-ms 200 --prompt "Paper boat bobbing, still camera" --output boat.gif

# Codex route (ChatGPT plan, no API charge)
node ~/.claude/skills/gpt2-image/generate.mjs --via codex --prompt "A red kite over green hills, flat illustration" --output kite.png
```

Main flags: `--model sunburst|flare|2.6|flare-2.6`, `--quality low|medium|high|xhigh|max`, `--size 1024x1024|1536x1024|1024x1536|2048x2048|3840x2160|auto`, `--background transparent`, `--n 1-4`, `--ref` (repeat), `--mask`, `--via api|codex`. The full list and a prompting guide are in [SKILL.md](SKILL.md).

## Troubleshooting

| Message | Fix |
|---|---|
| `no way to make images yet` | Run `doctor.mjs` and follow its next steps. |
| `Organization must be verified` | Verify at https://platform.openai.com/settings/organization/general, wait 15 minutes. |
| `No API credit left` | Add credit in OpenAI billing, or use `--via codex`. |
| `Cannot find module 'openai'` / `openai package is not installed` | `npm install --prefix ~/.claude/skills/gpt2-image` |
| `Codex CLI is installed but not logged in` | `codex login` |
| `Invalid size` | Both sides a multiple of 16, longest side up to 3840, ratio up to 3:1. |
| Mask does nothing | The mask PNG needs an alpha channel; transparent pixels are the area to replace. |

Works well with the Nano Banana 3 image skill: install both and pick per job.

---

Made by Guy Aga for **Sparta by Guyaga**, the Hebrew-first AI club at https://guyaga.club. Members get the step-by-step video for this skill, the courses, hourly AI news and the community.
