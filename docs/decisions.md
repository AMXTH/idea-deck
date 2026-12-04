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
- **Auto-pause:** after 10 s with no voice, the REC key stays latched but the recorder shows PAUSED (amber lamp) and the counter stops. It keeps listening, so it picks up the moment you speak. Voice is told from room noise by a detector that learns the room's background level (fans, traffic, hum) and only counts sound clearly above it that has the shape of speech, plus any words speech recognition hears. A sound that stays loud and unbroken for over 4 s becomes "the room".
- **New ideas appear only when used:** a tape is made the first time you press REC or add a photo, so empty tapes never pile up.
- **Deleting a tape:** long-press a tape → Delete, with Undo in the toast.
- **Photos:** kept at most 1600 px; both the marked-up and the original copy are sent.
- **Dev notes:** the small tab on the right edge, filed as issues on `AMXTH/idea-deck` with the screen and idea attached. They are separate from your ideas. The Eight Windows "rate this device" tab and screen capture were left out; add screenshots from your gallery.
