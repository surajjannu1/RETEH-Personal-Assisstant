# Session Wrap-Up Protocol

Whenever the user says **"wrap up"** or asks to end/wrap up the coding session, automatically perform the following steps before ending:

1. **`xignore/TODAY_WORK_SUMMARY.md`**:
   - Create or update this file with a complete summary of all features implemented, bug fixes, layout modifications, and refactoring completed during the session.

2. **`xignore/COMMANDS_CHEAT_SHEET.md`**:
   - Update this cheat sheet with all terminal, dev server (`npm run dev`), production build (`npm run build`), backend startup (`uvicorn`), and test verification (`pytest`) commands used during the session.

3. **`xignore/USER_QUESTIONS_AND_ANSWERS_LOG.md`**:
   - Append all user requests, design decisions, and feedback asked during the session along with exact technical solutions and answers provided.

4. **`xignore/PROJECT_COMPLETION_PROGRESS.md`**:
   - Update the project completion status report with module-by-module percentage progress, active features, and overall completion rate.
