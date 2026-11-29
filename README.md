# Word Dash — word games

[word-dash.site](https://word-dash.site/) hosts a collection of browser word games. The homepage (`/index.html`) lists every game; each game lives in its own subfolder.

| Game | Folder | URL |
| --- | --- | --- |
| Word Dash | `word-dash/` | https://word-dash.site/word-dash/ |
| Reverse | `reverse/` | https://word-dash.site/reverse/ |
| Password | `password/` | https://word-dash.site/password/ |
| Can I Bring? | `can-i-bring/` | https://word-dash.site/can-i-bring/ |
| Word Factory | `word-factory/` | https://word-dash.site/word-factory/ |
| Reverse Pattern | `reverse-pattern/` | https://word-dash.site/reverse-pattern/ |
| Word Safe | `word-safe/` | https://word-dash.site/word-safe/ |
| The Forbidden Letter | `forbidden-letter/` | https://word-dash.site/forbidden-letter/ |
| Double Agent | `double-agent/` | https://word-dash.site/double-agent/ |
| Word Harvest | `word-harvest/` | https://word-dash.site/word-harvest/ |
| The Perfect Guess | `perfect-guess/` | https://word-dash.site/perfect-guess/ |
| Word Battle | `word-battle/` | https://word-dash.site/word-battle/ |
| Overlap | `overlap/` | https://word-dash.site/overlap/ |
| Blackout | `blackout/` | https://word-dash.site/blackout/ |
| Letter Wars (prototype, not on the homepage) | `letter-wars/` | https://word-dash.site/letter-wars/ |

To add a game: create a new subfolder with its own `index.html` (use relative paths), then add a card for it to the list in the root `index.html`. If the game uses a service worker, register it with a scope limited to its folder and give its caches a unique name prefix.

The root `sw.js` is a retired worker that unregisters the old root-scoped install from before the move.

---

## Word Dash

A fast two-player word-guessing game with consecutive alphabet letters, a countdown, live API words, difficulty modes, and optional real-time multiplayer.

### How to play

1. Open [Word Dash](https://word-dash.site/word-dash/). First-time players see a **four-step How to play guide**: the goal, controls and timer, clue-giving tips, and choosing One Device or Duo. Use **Back** and **Next** to navigate; finishing opens the game-mode selector. The modal opens at the top and won't auto-appear after you've completed it on that device. Reopen it using **How to play** on the mode picker or the **📖 / ❔** buttons in the game.
2. Choose **Play on one device**, **Create a two-player room** or **Join room**.
3. For a two-device game, the host creates a room and taps **Share invite** to open the phone or tablet's native share sheet (Messages, WhatsApp, AirDrop, etc.). The invite includes the room URL and code. **Copy invite** remains available, and is used as a fallback if native sharing is unsupported.
4. Both players choose their role for the round: **Describer** or **Guesser**. The selections must be different.
5. The host chooses the timer (30–300 seconds), difficulty (Easy through Impossible), and number of consecutive alphabet letters (1–26; 26 means A–Z).
6. When the host presses Start, fresh words load from Datamuse and the timer begins.
7. The describer sees all words and taps **Got it**, **Pass**, or **Missed**. The guesser sees **only the current letter, its unanswered/passed/missed state, the time, and progress**, not the answer list.
8. The two screens share the same game state, including sound/letter announcements on supported devices.
9. When you win or run out of time, both players see the outcome and all words.
10. **New game** resets the roles on both connected devices, while keeping the same room.

The original one-device mode remains available. Words are sourced from the [Datamuse API](https://www.datamuse.com/api/); there is no hardcoded fallback word bank. Duo loads words with a lighter first request, retries with alternative API requests when necessary, and displays loading progress and specific failure details on both devices so a failing letter cannot go unnoticed. **All difficulties now use single-word answers only** (no spaces, hyphens, or phrases). **Easy prioritises familiar, high-frequency nouns** instead of choosing random dictionary words; for uncommon starting letters, it gently broadens the selection while staying API-only. The app remembers recently used words locally to reduce repetition.

The audio button uses the shorter labels **Mute** and **Unmute** (for countdown beeps and spoken letters).

### Technical design

The site runs entirely on **GitHub Pages**, which is static hosting and does not host WebSocket servers. Multiplayer uses **PeerJS 1.5.5** and encrypted **WebRTC data channels** between browsers. The public PeerJS Cloud handles signalling so no separate Word Dash backend is required for casual sessions. The host is authoritative: it generates the words, advances the letter, maintains the countdown, and sends synchronised state to the guest. A guest who is guessing is **not sent the answers** before the result screen.

The room code is an unguessable random eight-character string. Rooms are ephemeral: both browser tabs must stay open, and a host leaving closes the room. This is intended for friendly games, not anti-cheating competitions; the host's browser inherently knows the words and can inspect them using developer tools.

**Networking:** Duo works over the internet, so both devices must have an active network connection. It works whether the devices are on the same Wi-Fi or on different networks. **Reliability caveat:** the free PeerJS Cloud is a shared public service and is not guaranteed. Some restrictive networks may block peer-to-peer connections. For production-grade matchmaking or reconnection guarantees, switch to a managed realtime backend or self-hosted PeerServer with TURN support.

### PWA and updates

Install from your browser's **Add to Home Screen** or **Install App** option. The app uses a network-first service worker to fetch newly deployed GitHub Pages versions. Code updates are checked regularly and deferred during an active multiplayer game so nobody is disconnected by an automatic refresh. Multiplayer requires an internet connection, but previously cached solo screens may be usable offline (new API words still require connectivity).

### GitHub Pages

Under **Settings → Pages**, select **Deploy from a branch → main → /(root)**. The site is available on the custom domain:

https://word-dash.site/ (games list) — Word Dash itself is at https://word-dash.site/word-dash/

No build step or API key is required for the current setup. Future changes to Datamuse's API terms or PeerJS Cloud availability may require configuration or another provider.

---

## Reverse

A pass-and-play party game for 2–12 players on one device.

1. Choose how many people are playing and (optionally) enter their names in seating order. First-time players see a four-step **How to play** guide, which can be reopened with **❔ How to play**.
2. On your turn you're shown a celebrity name. Record yourself saying it.
3. The name is hidden and your recording plays **backwards**. Listen as often as you like, then record yourself copying that backwards sound.
4. Pass to the next player. They hear your copy reversed (which should sound like the original name) and guess out loud.
5. Reveal the answer and tap **Got it!** (the recorder scores +1) or **Didn't get it**. The guesser takes the next turn, round the circle.
6. The first player to **10 points** wins.

### Technical notes

- **Celebrity names are live, with no hardcoded list.** The game combines the [Wikimedia pageviews API](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/) (the 500 most-read English Wikipedia articles over the last three months) with Wikipedia's [short descriptions](https://www.mediawiki.org/wiki/API:Main_page). It keeps people whose description mentions film, music, sport or TV, and excludes politics, crime and adult content. The list is cached in `localStorage` for a week, and an older cached list is used if a refresh fails. Recently used names are remembered so they don't repeat.
- **Audio** is captured as raw PCM through the Web Audio API (an AudioWorklet, with a ScriptProcessor fallback), so reversing works the same in every browser. Silence is trimmed and the volume normalised. The microphone is released after each recording. Recordings stay in memory for the current turn only and are never uploaded.
- Scores are saved in `localStorage`, so an unfinished game can be resumed after a reload.
- Recording requires HTTPS (GitHub Pages) or `localhost`.

---

## Password

A single-player, levelled word puzzle. Each level asks you to set a password that meets a list of requirements before a countdown runs out.

1. Each level lists requirements, for example **Must be 3 letters**, **Must contain an O** and **Must end with G**. Any real English word that meets them all counts (DOG, LOG, FOG…). First-time players see a three-step **How to play** guide, which can be reopened with **❔ How to play**.
2. Requirements switch from ✗ to a green ✓ as you type.
3. Press **Enter** to submit. If a requirement isn't met, the letter tiles turn red, the password shakes with **Password requirement not set**, the missed requirements turn red and the input clears. Words that aren't real are also rejected.
4. Each password must be unique: from level 2 there's a **Can't be a password you've used** requirement.
5. Setting a password takes you up a level and resets the clock. Level 1 gives 60 seconds and each level after gives 2.5 seconds less, down to a minimum of 20. Words get longer (3 up to 9 letters) and the rules get harder: letter positions, letter pairs, vowel counts, double letters, banned letters and exact letter counts.
6. When the clock runs out the game ends. You see how many passwords you set, one word that would have worked, and your best score.

### Technical notes

- **Words are live, with no hardcoded word list.** The game makes one [Datamuse](https://www.datamuse.com/api/) request per word length (3–9 letters) with frequency and part-of-speech data, and caches the result in `localStorage` for a week. Common, non-proper words become targets. Requirements are generated from a target word, so every level can be solved. The generator also counts how many words in the list satisfy the rules, so early levels have several answers and later ones have fewer (always at least two).
- Common words from the cached lists are accepted instantly. Any other answer is checked against the [Free Dictionary API](https://dictionaryapi.dev/), because Datamuse returns any string you give it (even made-up words like "dgo"). If the dictionary can't be reached, the answer is rejected with a connection message rather than accepted.
- Recent target words are remembered so they don't repeat across games. The best score is saved in `localStorage`.
- The timer pauses while the tab is hidden or the How to play guide is open.
- Works with the on-screen keyboard or a physical keyboard.

---

## Can I Bring?

A single-player deduction game: "I'm having a party, but there's a secret rule about what you can bring. Can you figure it out?" The full brief is in `docs/can-i-bring-specification.md` (outside the site folder). This is Phase 1, built in the same single-file style as the other games.

1. Pick a difficulty: **Easy**, **Normal**, **Hard** or **Expert**. First-time players see a four-step **How to play** guide, which can be reopened with **❔**.
2. Each round starts with one **Invited** and one **Not Invited** word.
3. Type a word after **Can I bring...** and press **Ask** (or Enter). It goes into the Invited or Not Invited column. You can ask about as many words as you like. Made-up words, repeats and connection problems don't count.
4. **I've solved it!** shows six words you haven't seen (three of each). Mark each one Invited or Not Invited. All six must be right; if not you only see "Not quite! Keep experimenting." and the next attempt uses six different words.
5. **Get a hint** gives, in order: the rule's family, one more word for each column, then a specific clue. After that, each hint adds more example words.
6. **Reveal rule** ends the round with 0 points and resets your streak. Every finished round shows the rule and why each word was in or out.

**Scoring:** each round starts at 1,000 points. Each word asked costs 20, each hint 100 and each failed "I've solved it!" 150. A solve always scores at least 100. Total score, streak, best streak, rounds solved and fewest guesses are saved in `localStorage`. An unfinished round is saved too, so a refresh resumes it. Starting a new round instead counts as giving up.

### Rules

There are 55 rules from the brief's spelling, vowel/consonant, hidden word and alphabet/keyboard groups. Each one is a plain function in the `RULES` list near the top of the script, with its difficulty, plain-English description, hint and a short "why" note for the round summary. Vowels are A, E, I, O and U; Y counts as a consonant.

A rule (with its chosen letter, number or word) is only used if the word lists give at least 12 Invited and 12 Not Invited example words. Otherwise the game picks another. In practice this switches off "every letter appears an even number of times", "no vowels", "hidden month" and palindromes, plus some hidden animal/word choices. The hidden weekday rule and Phase 2 rules (remove a letter or reverse to make another word, compound words, and noun/verb grammar rules) aren't included yet.

Rules cycle through a shuffled bag per difficulty, avoid the same family twice in a row, and the last 20 rule settings and 200 example words are remembered so they don't repeat soon.

### Words

- **Examples come live from Datamuse.** One request per word length (3–10 letters) gives familiar words with frequency and part-of-speech data, cached in `localStorage` for a week. Examples are common words whose main meaning is a noun (things you could bring), excluding proper nouns, plurals of other examples, offensive words and grammar words like "and". Rules that need unusual letters (Z, a hidden CAT, "EE") also run a targeted spelling search.
- **Typed words are checked with the [Free Dictionary API](https://dictionaryapi.dev/).** Datamuse returns any string you give it, so it can't tell real words from made-up ones. Common words from the cached lists are accepted instantly. A failed lookup shows "We couldn't check that word right now" and never counts as Not Invited.
- **The six "I've solved it!" words are chosen to rule out other explanations.** The game finds every other rule that fits all the words on the board, then picks words those rules would get wrong.
- The rule lives in the browser, so it can be found with developer tools. That's fine for casual play and streaming.

---

## The ten solo games

Word Factory, Reverse Pattern, Word Safe, The Forbidden Letter, Double Agent, Word Harvest, The Perfect Guess, Word Battle, Overlap and Blackout come from `docs/word-dash-ten-game-specification.md` (outside the site folder). They're all single-player and built the same way as Can I Bring?: one `index.html` per folder with inline CSS and plain JavaScript, a first-visit **How to play** guide (reopen it with **❔**), a mute button, a back link and the shared navy/lime/purple look. Every game saves its current round or run, stats and settings in `localStorage`, so a refresh carries on where you left off.

### Shared behaviour

- **One word pool for every game.** Fifteen Datamuse requests, cached for a week under `wordgames.pool.v2` and shared by all ten games:
  - eight spelling queries (`???` … `??????????`) give words of every length;
  - seven "nouns often described as *red / young / long / high / hot / great / small*" queries (`rel_jja`) bring in about 500 everyday nouns (CAT, HOUSE, PAPER…).
  The spelling queries alone are heavily skewed to words starting with A, P and S and miss most everyday words, so games prefer the everyday nouns for answers and targets.
- **Typed words are checked with the Free Dictionary API.** Very common pool words (frequency ≥ 4 per million) are accepted instantly; everything else is looked up. Results are cached under `wordgames.dict`. A failed lookup is "unavailable": it never costs points, lives or a turn, and the same word can be retried.
- **Answers are confirmed before a round starts.** Each game's target, witness or seed is looked up with the dictionary (not just the pool) before play begins. If the dictionary doesn't answer, the game shows **Try again** rather than starting with an unchecked word.
- **Friendly content.** Offensive words are refused as input and never used as answers. Blackout also skips sentences that mention drink, drugs, violence, religion or similar topics.
- **No timers.** Every game is untimed.

| Game | How it works | Scoring |
| --- | --- | --- |
| Word Factory | A machine applies a secret transformation (reverse, rotate, sort, drop vowels, letter shifts, alternate letters, swapped pairs, reversed halves, vowels → \*). Expert machines apply two in a row. Two examples are chosen so that look-alike machines are ruled out where possible. Feed it real words, then predict its output for three new words. | 1,000 − 20 per experiment − 150 per failed prediction, minimum 100 on a solve |
| Reverse Pattern | You see the answer and a marker pattern (● correct position, ◐ wrong position, ✕ not present). Find any real word that would produce it. Repeated letters are scored the standard way (exact matches first). | 1,000 − 50 per non-matching guess, minimum 100 |
| Word Safe | Find one word that matches every lock: letters, vowels, different letters, double letters, repeated letters, letters from A–M, and the alphabet sum (Hard). Easy 2–3 locks, Normal 4, Hard 5. | 1,000 − 50 per miss, minimum 100 |
| The Forbidden Letter | Answer a spelling challenge, then ban one of your word's letters forever. Three lives. A challenge is only offered if a known unused word still fits it. When none can be found, the run ends with "No more challenges available". | 100 per challenge |
| Double Agent | Two secret words of the same length. Every guess shows how many letters it shares with each (letters count up to the number of times they appear in both). Easy also counts letters in the exact spot. Includes letter notes. Easy 4 letters / 20 guesses, Normal 5 / 18, Hard 6 / 14. | 1,000 − 40 per guess, minimum 100 |
| Word Harvest | Make words of 3+ letters from a 6–9 letter seed, using each letter as often as it appears. No "100%" total is claimed. Milestones at 5, 10, 20 and 30 words. | 10 per letter |
| The Perfect Guess | Each letter costs 1–5 coins (fixed per run). You start with 60 coins. Each challenge has a spending limit. Too-expensive words are a free price check. A wrong affordable word costs a life. | 100 per challenge + coins left |
| Word Battle | Words are attacks: 2 damage per letter (max 24) plus upgrades, doubled if they match the monster's weakness. Monsters hit back if still standing. Once per fight a palindrome halves the next hit. Three monsters per stage, then choose +2 attack, +10 max health or a heal. Words can't be reused in a run. | 100 per monster + 50 per stage |
| Overlap | LEFT + ? + RIGHT. Find a middle word that makes a closed compound with both sides (SUN + FLOWER + POT). Any middle word that works is accepted. Hints: length, then first letter. | 1,000 − 50 per miss − 100 per hint, minimum 100 |
| Blackout | A Wiktionary example sentence (8–20 words) is hidden behind blocks. Small grammar words start visible. Guess words to reveal every place they appear. Hints: the dictionary meaning, then reveal a word. | 1,000 − 20 per miss − 100 per hint, minimum 100 |

### Puzzle sources and limits

- **Overlap** looks for middle words with Datamuse (`*word` and `word*`), keeps compounds whose two halves are common real words, and confirms both joined words with the dictionary. Most middle words don't work, so each preparation tries several within about 14 requests. While you play, it prepares up to two spare puzzles in the background. Middle words that didn't work are remembered for a week. If none is found, you see **Try again**.
- **Blackout** uses example sentences from the Free Dictionary API, which serves [Wiktionary](https://en.wiktionary.org/) content under CC BY-SA 3.0. The end screen credits the source entry. It takes single, complete sentences only, with no names, numbers or quotes. Words the sentence contains are accepted without a separate dictionary lookup, so inflections like PLAYED always work (an exception to the usual rule). Sentences are never invented.
- Datamuse's lists aren't a complete dictionary, so "no more challenges" and "spent out" endings in The Forbidden Letter and The Perfect Guess mean the game couldn't find one, not that none exists.

### Analytics

Each game pushes events to the existing GTM `dataLayer` (`GTM-NL6R6X24`). No words, guesses or answers are ever sent, and gameplay never waits for analytics. Every event has `game_id` (the folder name) and `mode: "solo"`.

| Event | When | Extra parameters |
| --- | --- | --- |
| `game_start` | The first round or run of a visit | `difficulty` |
| `replay` | Next round, or a new run after one ends | `difficulty`, `replay_type` |
| `round_start` | A puzzle is ready, or a new challenge / monster appears | `difficulty`, `round_index`, `preparation_ms`, `cache_hit` |
| `round_complete` | A puzzle is solved, or a challenge, monster or milestone is cleared | `difficulty`, `round_index`, `score`, `attempts`, `hints_used`, `active_duration_ms` |
| `round_end` | A puzzle ends (puzzle games). `outcome` is `solved`, `revealed`, `lives_exhausted` or `abandoned` | as above, plus `outcome` |
| `game_over` | A run ends (Forbidden Letter, Perfect Guess, Harvest, Battle) | `difficulty`, `outcome`, `score`, `rounds_completed`, `active_duration_ms` |
| `hint_used` | A hint is given (Overlap, Blackout) | `difficulty`, `hint_type` |
| `help_open` | How to play opens | `entry_point` (`first_visit` or `help_button`) |
| `api_error` | First word-service failure on a page | `provider`, `operation`, `error_type` |

`active_duration_ms` pauses while the tab is hidden and while a word is being checked. Terminal events are flagged in the saved round so a refresh can't send them twice.

**GTM setup still needed:** these events only reach GA4 once GTM has tags for them. Do this in GTM:
1. Create a **Custom Event** trigger matching `game_start|replay|round_start|round_complete|round_end|game_over|hint_used|help_open|api_error` (use regex matching).
2. Create **Data Layer Variables** for `game_id`, `mode`, `difficulty`, `round_index`, `score`, `attempts`, `hints_used`, `active_duration_ms`, `outcome`, `rounds_completed`, `preparation_ms`, `cache_hit`, `replay_type`, `hint_type`, `entry_point`, `provider`, `operation` and `error_type`.
3. Create a **GA4 Event** tag with Event Name `{{Event}}`, add those variables as event parameters, and fire it on the trigger.
4. In GA4, register the parameters you want to report on as custom dimensions (or metrics for `score`, `attempts` and `active_duration_ms`).
5. Check it in GTM Preview and GA4 DebugView.

---

## Letter Wars (Phase 1 prototype)

Letter Wars comes from `docs/letter-wars-scope.md` (outside the site folder). This is **Phase 1 only**: a playable experiment to find out whether spelling one answer with a teammate, a letter each, is fun enough to build further. It's live at [/letter-wars/](https://word-dash.site/letter-wars/) but deliberately **not on the homepage**, and the page has `noindex`. Phase 2 needs explicit approval.

### How it plays

- You and a stand-in teammate (🤖, computer-controlled) against three stand-in teams. Five rounds of 60 seconds, each with a category (Animals, Musical Instruments, Monsters, Fruit, Vegetables, Countries, Sports, Jobs, Clothing, Parts of the Body). Categories you played last match are avoided.
- Turns alternate, one letter each, from the full alphabet. On a turn you can **add a letter** (type it and press Enter, or tap it and then **Add**), **pass**, **undo** or **ask to submit**.
- **Submitting** needs a letter from both teammates and the teammate's agreement. If the teammate says keep going, **they** add the next letter (they can't pass or submit first). With a keyboard, Enter on an empty turn asks "press Enter again to submit", so a stray double Enter can't submit.
- **Passes:** 3 per match, shared by the team. **Undo** (the one Phase 1 power-up): take back the last letter once per match; it's still your turn afterwards.
- **Scoring:** letter values like a tile game (A = 1 … Q, Z = 10) plus 2 for the 5th letter and each one after. A word that isn't on the category's list scores 0, and so does running out of time, even with a right word on the board. No speed bonus.
- **Reactions** 🤷 🤔 💡 😱 🎉 never cost a turn and have a 3-second cooldown. The teammate reacts when it changes its mind, gets it, or hits a dead end.
- **Stand-ins** use the same rules and actions as you. Each keeps a word in mind that fits the letters so far, prefers everyday answers, and switches when you go elsewhere. They sometimes misread you (switch to another word that still fits) or misspell believably (C for K, I for Y), and they never wait so long that the clock runs out. Opponent teams think a little slower than your teammate, and hurry once your team is done so you aren't left waiting.
- A refresh starts a new match: a timed match against live stand-ins isn't resumed.

### Code and tests

- The page is built like the ten solo games, with one addition: the rules live in a separate engine (between `LW-ENGINE-START` and `LW-ENGINE-END` in `letter-wars/index.html`). It's pure and deterministic, with no DOM, timers or network: time is passed in and randomness is seeded. It holds the match state, the actions (`letter`, `pass`, `undo`, `propose`, `respond`, `react`), the curated category answers and the stand-in logic, so it can move to a server for real multiplayer later.
- Every action carries the turn number it was made on, so double clicks, double Enter and late stand-in moves are refused as stale rather than applied twice.
- **Tests:** `node --test tests/` (Node 18 or later). They load the engine straight from `letter-wars/index.html` and cover scoring, category matching, turn order, stale and malformed actions, the both-teammates rule, passes, undo, proposals and rejections, deadlines, reactions, the stand-ins adapting, and 200+ simulated stand-in-only matches that must all finish.
- Category answers are single words, generous on purpose (accepting both spellings, and some plurals like TEETH). Answers are checked in the browser in Phase 1; the scope wants that on the server once real players compete.

### Playtest settings

Add these to the URL, for example `/letter-wars/?round=45&teams=6`:

| Setting | Default | Meaning |
| --- | --- | --- |
| `round` | 60 | Seconds per round (10–300) |
| `rounds` | 5 | Rounds per match |
| `teams` | 4 | Teams in the match, including yours (2–12) |
| `passes` | 3 | Passes per team per match |
| `undos` | 1 | Undos per team per match |
| `bot` | 1 | Stand-in thinking time multiplier (0.5 = twice as fast) |
| `retry` | off | `retry=1`: a wrong answer clears the word and the round carries on |
| `seed` | random | Replays the same categories and stand-in choices |
| `debug` | off | Logs every engine event to the console and shows what each stand-in is spelling; `debug=quiet` logs without the panel |

### Analytics

Events go to the same GTM `dataLayer`, with `game_id: "letter-wars"`. No words or answers are sent.

| Event | When | Extra parameters |
| --- | --- | --- |
| `lw_match_start` | A match starts | `teams`, `rounds`, `round_seconds` |
| `lw_round_end` | A round ends | `round`, `result` (`valid`, `invalid`, `timeout`), `letters`, `seconds`, `passes_left`, `proposals`, `rejections`, `teammate_changes` |
| `lw_proposal` | A submit request is answered | `by` (`you` or `teammate`), `accepted`, `valid` |
| `lw_pass`, `lw_undo` | You pass or undo | `round` |
| `lw_reaction` | You send a reaction | `reaction` |
| `lw_match_end` | The match ends | `rank`, `teams`, `score`, `valid_rounds`, `passes_used` |
| `lw_play_again` | Play again is pressed | `rank` |

### Not in Phase 1

Real two-player play, matchmaking, joining live matches, reconnection, accounts, rankings, invites, other power-ups, free-text notes, game modes and server-side answer checking. These are Phases 2–6 in the scope.
