---
name: neon-motion
description: Make fast neon 3D motion-graphics videos (Reels 9:16 or full-screen 16:9) entirely with code. Black OLED look, mirror floor, flowing transitions, captions, synthesized futuristic sound. Use when the user wants an animated promo, explainer, product teaser or "a video like the kettle one".
---

# Neon Motion

You write a film as one JavaScript file (three.js). A hidden Electron window renders it frame by frame, ffmpeg makes the MP4, Python makes the sound. No video editor, no stock footage.

## First run
1. Needs Node 20+, ffmpeg on PATH, Python 3 with numpy (only for sound) and a real GPU. Check each one. If something is missing, tell the user what and why, and ask before installing.
2. If this folder lives in `.claude/skills`, copy it into the user's project (for example `./neon-motion`) and work in the copy.
3. `npm install` in that folder. The first check downloads four open fonts from Google Fonts.

## Making a film
1. Ask only what you cannot guess: the topic, Reel or full screen. Then write a script: hook in the first sentence, short sentences, 12–35 s, about 2.3 words per second, a question at the end. Never invent facts or numbers.
2. `node make.mjs new teaser --script "Your *script* here."` creates `films/teaser.js` (copy of the starter) and `films/teaser.json` (words with times; `*stars*` = italic emphasis).
3. Voice, optional: use the user's own recording or their own text-to-speech account. Get word timestamps (ElevenLabs "with timestamps", Whisper, any transcriber), put them in `words` as `{w, s, e, em}`, set `voice` to the audio file and `dur` to the end + 1.3 s. Do this before animating: every scene hangs on word times. Do not clone a real person's voice without their consent.
4. Rewrite `films/teaser.js` scene by scene. Replace the starter's content, do not just recolor it.
5. `node make.mjs check teaser` (add `--wide`), then open the PNG in `out/` and look at it. Use `--at 3.1,3.2,3.3` to inspect a transition. Fix cropping, overlaps, unreadable text. Repeat.
6. `node make.mjs render teaser` (Reel, 30 fps) or `--wide` (2560×1440, 60 fps). Run one render at a time: parallel ones run out of memory.

## API (engine/film.js)
```js
const F = await createFilm(env);            // F.P is true in portrait, F.S(n)/F.E(n) start/end of word n
const s = F.stage('#ff1c0a', '#ff6a00', { halo: 0.7 });  // black scene, two neon colors, mirror floor (floor: false removes it)
F.scene({ at, name, stage: s, draw: (t) => { /* move things */ F.view(s, [x,y,z], azimuth, elevation, wideW, wideH, reelW, reelH, { fov, zoom, roll, ap, focus }); } });
F.transition({ at, kind, color, fly, spot, round, dir });
F.flyby(at, 'orb');  F.cue(at, 'hit' | 'click');  F.maker('coin', (i) => mesh);
```
- `draw(t)` must depend only on `t` (no Math.random, no state): frames are rendered from many sub-samples. Use `rnd(i)`.
- `F.view` always fits the given width × height, separately for wide and Reel, so one film gives both formats.
- `at` of a transition must equal `at` of the new scene. Both scenes are drawn around the cut, so `draw` must work 0.35 s before and after.
- Transitions: `push` (both scenes travel, `dir: [x, y]`), `zoom` (dive into `spot`; with `round: true` through the hole of a letter: `F.letterHole(letter)`), `portal` (ring opens from a click), `flip` (tiles), `shrink` (the old scene becomes a small picture).
- `F.spot(object, halfWidth, halfHeight, localX, localY)` = the place on screen a transition starts from.
- Flying objects: cube, orb, arrow, kettle, or your own via `F.maker`.
- Helpers in `engine/light.js`: `clay gloss metal` materials, `text3` (letters in `.userData.L`), `box`, `arrow`, `ring3`, `fat` (thick neon lines), `tex` (draw on a canvas), `place` (instances), easings `seg io out inn back bump lerp`.
- `films/kettle.js` is the full 36-second example (`node make.mjs check kettle`). Read its parts for ideas: letters on blocks, a prompt bar, sketch → wireframe → model, assembling web page, tiles into bars, 3D code, wall of frames.

## What makes it look good
- True black background and saturated neon. Each scene gets its own color pair. Never sand, beige or gray.
- Never a hard cut and never a still shot: something new every 0.5–1 s, the camera always drifts, objects cross in front of the lens.
- Connect scenes through a real object: fly through a letter, a button, a screen.
- One idea per scene. Big shapes, lines at least 4 px, text at least 60 px (Instagram compresses to about 720p).
- In a Reel keep the bottom 20 % and the right edge free for the app's buttons.
- Letters with a tail (p, g, y) must stand above the floor.
- Make your own story, objects and texts. Do not copy other creators' characters, logos or footage.
- Say honestly that the video is AI-made where the platform asks for it.
