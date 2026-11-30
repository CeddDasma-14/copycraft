# Lessons Learned

> Updated after every correction. Reviewed at session start.

Format: **Mistake** → **Rule to prevent it**

---

### 10. Rewriting git history deleted the removed files from the working folder (Nov 30)
**Rule:** Before removing files from history, back up (git bundle) and copy those files aside; afterwards check each one exists by name ([ -f file ]), never by counting command output lines. Restored from the bundle this time.

### 9. A page reload wiped the work in progress (user report, Nov 29)
**Rule:** Any editor must keep the current work across a reload from day one, not only in named saves. Save the light part (settings, positions) instantly on every change and the heavy part (photos) shortly after; restore without an undo step; and make sure anything automatic (like auto-applying a recommendation) remembers it already ran, or a restore will undo the user's choices. Test it by reloading right after a change.

### 8. Simple white removal erased a white bottle cap (user report, Nov 29)
**Rule:** Test every image tool with a product that shares the background colour (white cap or white sneaker on white), not only with products that stand out. A fill from the edges must be stopped by outlines with their gaps sealed, and tools that cannot separate same-coloured parts must say so in the UI and point to the one that can (AI removal).

### 7. Reference colours still followed the soda poster (lightest colour = background)
**Rule:** Anything that reads a reference must be tested with at least one reference that looks nothing like the soda poster (dark or saturated background, e.g. the red pizza poster). Pick colours by area and contrast, not by assumptions from the first design. When a feature only copies part of a style (colours, not layout), say so in the UI and point to the next step.

### 6. Wrote in the plan that a feature had moved into a stage, then never built it
**Mistake:** The Nov 26 re-plan said "text and layer effects moved into S7/S8", but S7/S8 shipped without them. "Share designs as a file" from the original plan was dropped without a stage. Both surfaced only when the user asked what's left.
**Rule:** When re-planning, every feature from the old plan must land in a specific stage's checklist, not in a note. Before marking a stage done, re-read its plan row and tick each promised item.

### 5. Trusted a browser API and a test environment without checking them
**Mistake:** `document.fonts.check()` said a font was ready when it hadn't downloaded, so Bebas Neue silently fell back to another font. Headless Chrome's GPU canvas also garbled small text, which looked like an app bug.
**Rule:**
- When rewriting rendering code, compare exports pixel by pixel against the previous commit (run the old version side by side), not just fingerprints.
- Run visual checks in headless Chrome with `--disable-accelerated-2d-canvas --disable-gpu`.
- Always `document.fonts.load()` the fonts a canvas needs.

### 4. Shipped a logo that looked pixelated on a real screen
**Mistake:** Parts were drawn at exactly 1080 px poster size, so the logo blurred when enlarged or on a high-density screen. My tests checked behaviour, not sharpness or speed. The fix (2× drawing) then made every change take about 140 ms, and only measuring showed it.
**Rule:** For anything visual, test at `deviceScaleFactor: 2` with the part enlarged, and look at a close-up. Measure the time to paint after a change (two animation frames); sliders and typing must stay under ~30 ms. Keep the source resolution of user images (logo, photo) instead of copying them into poster-sized canvases.

### Carried over from other projects

### 3. Expanded the task beyond what was asked
**Rule:** Do only what the user asks. If something extra seems useful, mention it in one line as an option and wait. Never build it or slip it into prompts or plans.

### 2. Corrupted ₱/emoji by editing a file with Windows PowerShell
**Rule:** Never edit source files with PowerShell `Get-Content`/`Set-Content`. Use the Edit tool, or Node with `"utf8"`. After scripted edits, grep for `â|ð|Ã`.

### 1. Asked discovery questions already answered in the project docs
**Rule:** Before asking a planning question, check `Poster-Style-Copier-Plan.md` (or `graphify query`). Ask only about gaps.
