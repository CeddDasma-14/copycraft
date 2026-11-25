# Lessons Learned

> Updated after every correction. Reviewed at session start.

Format: **Mistake** → **Rule to prevent it**

---

### Carried over from other projects

### 3. Expanded the task beyond what was asked
**Rule:** Do only what the user asks. If something extra seems useful, mention it in one line as an option and wait. Never build it or slip it into prompts or plans.

### 2. Corrupted ₱/emoji by editing a file with Windows PowerShell
**Rule:** Never edit source files with PowerShell `Get-Content`/`Set-Content`. Use the Edit tool, or Node with `"utf8"`. After scripted edits, grep for `â|ð|Ã`.

### 1. Asked discovery questions already answered in the project docs
**Rule:** Before asking a planning question, check `Poster-Style-Copier-Plan.md` (or `graphify query`). Ask only about gaps.
