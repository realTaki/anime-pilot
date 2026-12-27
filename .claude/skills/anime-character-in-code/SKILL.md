---
name: anime-character-in-code
description: How to build a stylised anime or cel-shaded 3D character in code, in any engine (three.js, Unity, Godot, Unreal, Blender scripts, Clay) - getting and measuring reference drawings, headless rendering for fast compare-and-adjust loops, toon shading, outline, anime face and eyes, hair, body, clothes, rig, swinging cloth and walk. Use this whenever the user wants an anime, Genshin-style, toon or stylised humanoid (hero, player, NPC, villager), hands over character art to turn into a model, asks how to do any one part of the look (cel shading, outlines, eyes that glisten, hair highlights, a face that works in profile, cloth physics), or wants such a character fixed, even if they only say "make this character" or "make another one like the pilot".
---

# Anime character in code

The method in one line: **measure a drawing, write the measurements down as tables of numbers, compute every part from them, render without a window, lay the render over the drawing, and change the number that is wrong.**

It works because every step can be checked. Judging by impression ("looks close") failed again and again; laying one picture over the other did not.

## What to read

| Page | For |
|---|---|
| [references/iterate.md](references/iterate.md) | Getting reference pictures, measuring them, rendering headless in each engine, the adjust loop. **Read first** |
| [references/shading.md](references/shading.md) | Two-tone light, shade colours, outline, rim, hair bands, baked contact shade, with shader code |
| [references/face.md](references/face.md) | Proportions, eyes drawn in the shader, glisten, blinking, why the face must change shape in profile |
| [references/body.md](references/body.md) | Body, hands, hair, clothes, bone weights, walk, swinging hair and cloth |
| [references/production.md](references/production.md) | Production repairs: geometric vs drawn features, layered ink, extreme-pose tests, export and runtime acceptance |
| [references/clay.md](references/clay.md) | Only for Clay Engine: beginning from the finished character in this repository, commands, traps |

`scripts/compare.py`, beside this file, measures drawings and overlays renders. It takes pictures from any engine and needs Python with Pillow.

The repository this skill comes from, https://github.com/andrewtdiz/anime-pilot, is a finished character that uses every technique here. Paths are from its root. It is TypeScript with three.js names, so it reads well from any engine:

| Technique | File |
|---|---|
| Two-tone light, outline | `src/player/toon.ts` |
| Eyes, blinking, profile | `src/player/face.ts` |
| Body as a solid, meshing it | `models/figure.ts`, `models/form.ts` |
| Head, hair, coat | `models/head.ts`, `hair.ts`, `coat.ts` |
| Hair bands, prints | `src/player/paint/` |
| Contact shade | `models/shade.ts` |
| Walk, springs, knees | `models/gait.ts`, `src/player/springs.ts`, `knees.ts` |
| Studio for photographs | `tests/studio.ts` |

## The order

Each step is measured from the one before it. A change late in the list is cheap; one at the top is not.

1. **References.** Flat front, side and back of the full body; head front, profile, three-quarter and back, ideally a normal/neutral reference too. Do not start from one pretty perspective picture.
2. **The render loop.** One command that builds, photographs fixed views and compares them, in under a minute. Make it before the model.
3. **Skeleton**, with the joints where the drawing has them.
4. **Bare body** as one solid. Clothes are cut from it or laid on it, so everything fits.
5. **Shader**: flat colour, one tone of shade, outline. Early, because shapes can only be judged in the final look.
6. **Head and face.** Get both the neutral geometry and the shaded face accepted at front, intermediate yaw and profile before investing in clothes or animation.
7. **Hair**, then **clothes**, then small hard things.
8. **Contact shade**, seams and prints.
9. **Walk and idle**, then **springs** for hair and cloth.
10. **The real scene**, with its light and camera.

Keep a whole figure for proportion checks, but isolate the head without hair or paint when diagnosing geometry. Start with a rough version of every part and replace them one by one. Never let a good final camera hide missing geometry.

## What makes it look anime

- **Drawn, not lit.** Flat colour with one crisp step to shade. No gradients, no realistic skin.
- **Shade has a colour.** Lavender on white cloth, deep blue on black, rosy on skin. Grey shade looks dirty.
- **The face combines a shaped three-dimensional surface and drawn features.** Keep the eye area broad without making the cheeks an egg; use controlled light and view-dependent corrections after the actual geometry works.
- **Eyes carry the character.** Large, layered, darker at the top, with lights that slide as the view moves.
- **A consistent screen-space line language**, not one uniform stroke: stronger silhouettes and lashes, tapered/internal strokes, subtle or absent nose lines; tint by material and suppress duplicate boundaries.
- **Big calm shapes, few details in the right places.** Seams and folds are drawn, not modelled.
- **Nothing hovers and nothing pokes through.** Hair rests on skull and chest, cloth on the body.
- **Never quite still.** Breathing, blinking, hair and cloth that arrive late.

## Working rules

- **Every number has a name and a source** ("half width of the waist, front drawing"). Then "a bit narrower" is one edit.
- **Change one thing per round**, and look at before and after on one sheet.
- **Not sure about a value? Render five of them** side by side and pick.
- **Compare lines and numbers, then ask someone who did not build it.** After an hour your eye accepts anything.
- **Keep the last accepted version** of each part until the new one is better.
- **Match the world.** A realistic figure in a painted world, or the other way round, looks out of place whatever its quality.
- **Make it your own.** A new character gets its own numbers, colours, clothes, name and emblem. Leave logos and lettering in the reference out.
- With parallel work: agree the coordinate system, reference, bone/anchor contract and render command first. Assign complete bounded assets or repairs with end-to-end acceptance, not disconnected technical specialties. Test integrated seams, weights and materials together.

## Before you say it is done

People find each of these within seconds:

| View | Look for |
|---|---|
| Head, every 5–15° all round, both shaded and neutral | egg-shaped mid-angle face, squashed or swimming features, double ink, no nose in profile, steps under the chin |
| Sides and back, in the walk and in extreme poses | cloth cutting through, hair or cloth hovering, hollow knees |
| Close on hands, eyes and hems | bad fingers, soft or stepped edges |
| Feet at every key pose, against the real floor | sinking in, floating, snapping on landing, sliding, boots folding |
| Slow orbit in the game's own light and camera | flicker, face lost in haze or shadow, black clothes lost in a dark room |

A deliverable is not accepted merely because it exports or opens. Re-import the exact asset into a separate consumer and inspect the real viewer, using the acceptance checks in [production.md](references/production.md). For a Clay-free browser path in this fork, see [docs/standalone.md](../../../docs/standalone.md) from the repository root; run its documented build and tests.
