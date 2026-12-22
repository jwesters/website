PALINDROME BUILDER 1.1
=====================
Extract the ZIP and open Palindrome Builder/index.html. Keep the assets folder beside it. The optional Firebase rules snippet is outside the game folder.
You can also publish the same files to GitHub Pages. The main game, checked
puzzle bank, sounds, music, local scores and daily puzzles work without a
network connection. No account is needed for local play.

GAMEPLAY
- Tap tiles to fill the next open position; tap a filled position to return
  that tile, or tap an empty position to choose where to put the next tile.
- Drag between positions or back to the word bank using a mouse or touch.
- Every tile must be used. The game accepts any arrangement that is an exact
  palindrome after ignoring spaces, case and punctuation. Digits count.
- Hints reveal and lock one correct position. Duplicate words are tracked as
  distinct tile instances.
- Easy: 3–4 words (800 puzzles); Medium: 5–7 words (2,300 puzzles);
  Hard: 8 or more words (2,500 puzzles).
- Practice: unlimited play; puzzles are shuffled without repeats within each
  pass through the verified bank. New live discoveries can optionally appear
  in Practice from the Palindrome Lab v5 engine (experimental setting).
- Timed: 180 seconds, as many puzzles as possible; the timer continues while
  a settings/help dialog is open. Score is recorded when the run ends.
- Daily: one puzzle per difficulty per UTC day, shared by all users running
  this version; a started daily puzzle, hints and progress survive reloads.
  Each difficulty has a separate fixed 400-day rotation with no repeats within
  any 400 consecutive UTC days. The timer continues while away. Skip uses
  the attempt. Saved daily progress from version 1 is retained.
- Score for a correct puzzle: max(10, 100 + 25*words + max(0,100-2*seconds)
  - 50*hints - 15*incorrect checks). Skips add zero. Time is measured from the
  start of each puzzle.
- Local top scores are saved when a run ends or the player starts a new run.
  Local preferences and daily state are stored using localStorage; clearing
  browser data resets them.

PUZZLES & GENERATION
The 5,600 starting puzzles include the original reviewed puzzles, results from
Palindrome Lab v5, and verified grammatical question/answer and location
templates. Every tile multiset is unique across all difficulty levels and every
answer was independently verified with the game's own normalization. The
daily pool is a higher-ranked subset of 400 entries per difficulty (1,200
total). A number of puzzles share grammatical constructions or names; some
generated sentences remain playful, poetic, or unusual. Exact letter symmetry
is guaranteed; each sentence has not been individually human-reviewed for
naturalness. The optional fresh-generation setting runs the familiar-word
version of the v5 search in a background worker and uses stricter quality
thresholds; it is experimental and cannot guarantee grammar. The verified
bank is used for daily and timed modes for consistent play. Practice can
continue with the bank if a browser prevents background worker use. The
bundled standalone worker supports browsers that allow Blob workers on local
file pages. No internet access is required for the generator.

ONLINE LEADERBOARDS (OPTIONAL)
Global scores are not configured by default, so the game is ready to play
locally. To enable global scores:
1. Choose YOUR Firebase project and create/choose a web app. Copy its web app
   configuration into assets/firebase-config.js, replacing null.
2. Enable Anonymous sign-in under Firebase Authentication.
3. Create or choose Firestore. Add the match block in firestore-addition.rules
   inside your existing match /databases/{database}/documents block. Do NOT
   replace unrelated game rules. Publish rules only after checking your project.
4. Host the game over HTTPS (e.g. GitHub Pages) and test anonymous sign-in
   and score submission. The optional leaderboard uses Firebase JS SDK 10.12.4
   via the CDN and needs an internet connection.
5. End a run, open High scores > Global, choose the matching mode/difficulty,
   enter a nickname and submit the score. The last unsubmitted eligible score
   is retained locally. Leaderboards show the top ten by score. Daily boards
   are separated by UTC date; an anonymous UID can submit once per daily board.
   Nicknames are limited to 3–16 ASCII letters/numbers/underscores with a
   basic client-side profanity filter. The rules validate basic field shape
   and score bounds. The game is client-side; scores are NOT tamper-proof.
No Firebase project was connected during development, so online functionality
requires a real configuration and live project testing. Do not paste private
admin credentials into this public web app.

ATTRIBUTION
Built from the user's Palindrome Lab v5 engine with a separate game interface
and familiar-vocabulary search mode. See LICENSE-SCOWL.txt for dictionary
provenance and license notices. The original sound synthesis and visual design
use no third-party image or audio assets.

MUSIC
Three original stereo ambient MP3 soundscapes are bundled locally:
- Glass Tide (3:12)
- Distant Horizon (3:27)
- Blue Hour (3:38)
Enabling Background music plays these continuously in shuffled order without
immediate repeats. No audio streaming, third-party songs or network required.
Sound effects remain synthesized and independently toggleable.
