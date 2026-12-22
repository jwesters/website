PALINDROME BUILDER 1.2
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
- Easy: 3–4 words (76 puzzles); Medium: 5–7 words (577 puzzles);
  Hard: 8 or more words (397 puzzles).
- Practice: unlimited play; puzzles are shuffled without repeats within each
  pass through the reviewed bank, with sentence patterns interleaved.
- Timed: 180 seconds, as many puzzles as possible; the timer continues while
  a settings/help dialog is open. Score is recorded when the run ends.
- Daily: one puzzle per difficulty per UTC day, shared by all users running
  this version; a started daily puzzle, hints and progress survive reloads.
  Separate fixed rotations contain 76 Easy, 400 Medium and 397 Hard puzzles,
  for 873 daily puzzles overall. The timer continues while away. Skip uses
  the attempt. Completed daily attempts are retained; an unfinished daily
  puzzle from an earlier release is replaced if it is no longer scheduled.
- Score for a correct puzzle: max(10, 100 + 25*words + max(0,100-2*seconds)
  - 50*hints - 15*incorrect checks). Skips add zero. Time is measured from the
  start of each puzzle.
- Local top scores are saved when a run ends or the player starts a new run.
  Local preferences and daily state are stored using localStorage; clearing
  browser data resets them.

PUZZLES & GENERATION
The 1,050 puzzles are selected for readability and meaning. This is deliberately
a smaller bank than 1.1: exact symmetry alone did not ensure meaningful English.
The audit consisted of three checks:
1. Direct sentences were individually screened for recognizable meaning.
2. Generated question/answer sentences use explicitly reviewed verb phrases,
   genuine names or family terms, and the grammatical Did + subject + verb
   construction. Some names and constructions repeat, and a few classic
   palindromes are playful. Templates were reviewed, not every name substitution
   individually by a human copy editor.
3. All answers, tile multisets, difficulty assignments, and daily rotations
   were validated programmatically using the game's actual normalization.
The unrestricted live-generation option was removed. All modes draw only
from this reviewed bank. The previous 5,000-puzzle goal was not retained in
order to eliminate awkward or incoherent filler. Medium and Hard each have
more than one year of nonrepeating daily puzzles; Easy has a shorter rotation.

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
and a revised, closed puzzle bank. See LICENSE-SCOWL.txt for prior dictionary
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
