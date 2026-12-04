# Idea Deck

A pocket recorder for new app ideas. Talk an idea out, and it becomes a tidy summary you can fix with the keyboard. Add marked-up photos, then hold Send to push a handoff to `AMXTH/ideas`.

**Open it:** https://amxth.github.io/idea-deck/ (Chrome on Android → ⋮ → Add to Home screen).

## First run
1. Settings → GitHub token: a fine-grained token for `AMXTH/ideas` and `AMXTH/idea-deck` with **Contents: read and write** on both and **Issues: read and write** on idea-deck.
2. Settings → Claude API key (for tidying).

## Develop
```
npm install
npm run dev
npm test && npm run build && node scripts/smoke.mjs shots
```
Pushing to `main` deploys to GitHub Pages (Settings → Pages → Source: GitHub Actions).

Handoff format: `ideas/<YYYY-MM-DD-slug>/idea.md`, `transcript.md`, `images/NN.jpg` (+ `NN-orig.jpg`), and `ideas/index.json`.
