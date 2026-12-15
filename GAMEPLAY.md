# Gameplay

Start with the [website tour](http://localhost:3000/tour), the five-module [Agent Initiation Protocol](http://localhost:3000/training), or [Operation First Signal](http://localhost:3000/demo). The training console saves guest progress in a signed browser cookie and supports skipping individual modules. The guest demo has three stages: a Caesar cipher, a field report with a hidden direction, and the final rendezvous choice. Progress lasts up to seven days in the current browser. Guest notes are kept in the current browser tab.

| Mission | Difficulty | Stages | Points | XP |
| --- | --- | ---: | ---: | ---: |
| The Missing Agent | Beginner | 5 | 20 | 200 |
| The Stolen Cipher | Intermediate | 6 | 40 | 400 |
| Blackout Protocol | Advanced | 7 | 60 | 600 |
| The Glass Embassy | Beginner | 4 | 25 | 220 |
| The Midnight Dispatch | Intermediate | 5 | 45 | 420 |
| The Silent Observatory | Advanced | 6 | 65 | 620 |

The engine supports choices, text, Caesar decoding, pattern recognition, evidence matching, logic, dialogue, ordered sequences, and case resolutions. The left column shows stages. The center contains the prompt, input, and briefing. The right column contains evidence, hints, and notes. On mobile, switch panels using the controls above the puzzle.

Answers are evaluated on the server. Whitespace and case are normalized, with punctuation preserved for sequence order and terms. A submitted answer is checked against the currently active stage. The final successful submission writes progress, XP, and the badge in one transaction. The seeded rank thresholds are 0, 200, 600, and 1,200 XP. Premium replays have a separate stage cursor and never repeat XP or badge grants. Players can control feedback sounds and motion from headquarters settings.

Administrators can create draft missions, preview stages, publish revisions, and archive cases. The player preview shows the prompts, artifacts, choices, hints, and evidence. Each save creates a new version. Previously purchased entitlements retain their original stage set. Edit fixture answers in `src/server/mission-content.ts` for new installations, and use the admin editor for existing databases.
