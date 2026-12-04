# Decisions made on your behalf

Calls made while building, so you can check them. Change any of them by leaving a dev note.

- **Name:** "Idea Deck" (working title).
- **Tables:** charcoal (default) and milky white, switched in Settings.
- **Send:** hold for half a second; a green ring fills.
- **Minute counter:** counts only time you're talking (pauses of more than 1.5 s don't count) and continues when you pick an idea back up.
- **Tidying:** Claude's small, fast model (`claude-haiku-5-5`), called straight from the phone with your key.
- **Handoff:** one folder per idea in `AMXTH/ideas`, one commit per send, plus `ideas/index.json` so the Archive loads in one request.
- **Re-hash:** re-sending updates the same folder; GitHub keeps the old version as history.
- **Wear:** drawn in code from a seed per idea, never an image.
- **Opening screen:** the deck if any ideas are open, otherwise the recorder.
