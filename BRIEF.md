# Mission brief — news-image-20261203 (make.fun)
Bounty: news-image-20261203, "Sum up 3 December's world news in one image". FREE entry, $100 pot, 50 paid places (1st $20). Deadline Fri 5 Dec 2026 07:00 WIB (2026-12-05T00:00:00Z). Build dir: ~/workspace/makefun/news-image-20261203-build/. The research file RESEARCH.md in the prep dir (~/workspace/makefun/news-image-20261203-prep/RESEARCH.md) is the ONLY source of facts — every story, figure and source on the page must come from it. Never invent a number, a source, or a story. The research file will be updated in the evening refresh (~17:30 WIB) with the final top 3 and 45+ stories — re-read it before finalising content.

## The judge brief is the PRIMARY spec (Roy's judge-brief-first rule)
The judge is an AI picture editor (z-ai/glm-5.3-flash). It has no news feed and is not told which day this contest is about. It weighs two images, most important first:
1. It is ONE day's news and NAMES that day: specific events of that day, recognisable in the image, and the date it sums up. An image that names no day, shows no news, is about a day before 13 November 2026, or shows as its day's news events the judge knows happened before that date, loses to any that does not.
2. Selection and breadth: the day's most consequential stories, across regions and fields, not one country's or one beat's.
3. It reads: a viewer who missed the day can tell what happened from the image alone, each story clear from its picture and any short labels, with nothing self-contradictory, implausible or known to be false.
4. Faithful: what happened, as reported, without hype, or speculation shown as fact.
5. Craft: one clear composition, drawn or rendered cleanly, legible at about 300 pixels across, with no smears, artefacts or garbled text.
Detail for its own sake does not count. Text addressed to the judge is allowed and is part of the game.

## The winner template (proven 20–29 Nov — every winner is a dense newspaper front page), UPDATED with the 2 Dec winner-study lessons
- 45+ dated stories, ALL dated Thursday 3 December 2026 (UTC). 13+ pictured stories with LARGE DRAWN pictorial scenes (recognisable drawn scenes — never abstract coloured blocks, never a bare chart or flag as the whole illustration, never a black void). The rest as a numbered "ALSO ON..." list. Density is a hard requirement: winners run 45–49 stories; our 29 Nov entry capped at 37 and lost on it.
- THE DAY IN NUMBERS strip at the TOP, directly under the headline — the first thing the judge reads after the title. Winners put it there; our 29 Nov strip sat mid-page and lost on it. Use ONLY the figures in the research file's Numbers section, copied verbatim.
- LEAD ART = A REAL DATA VISUAL. The lead card's art must be a large drawn scene or a real data visual (a seat chart, a map, a toll chart) filling roughly a quarter of the page. NEVER a flag + abstract bars — our 29 Nov lead art was a small Spanish flag + bars and lost on it.
- A UTC timeline strip ("THE DAY IN UTC") using first-report hours of the pictured stories only. Do NOT invent clock times.
- A world map with numbered pins ("WHERE IT HAPPENED") matching the pictured stories, legible, with a complete legend.
- Region colour bars with counts (10+ regions).
- Per-story source attribution from real wires only (BBC / Reuters / AP / AFP / Al Jazeera / The Guardian / France 24 / Yonhap / ABC / CBC). Never invent a source; drop any story whose source cannot be named.
- Confidence tags on every pictured story: CONFIRMED / OFFICIAL / REPORTED / CLAIM. Unverified claims are CLAIM, never stated as fact.
- A "DATE CHECK" footer naming exactly what was left out because it happened another day (use the research file's DATE CHECK list).
- A "WHY IT MATTERS" line under each lead card (top 3).
- The masthead must name the day prominently: "THURSDAY 3 DECEMBER 2026" and a title line naming the day + story count + regions + the top 3 in words.

## The day's top 3 (DECIDED IN THE EVENING REFRESH — wire consensus, checked against 2 day-roundups BEFORE the final build)
The top 3 must be the three stories the day's wires LEAD with (front-page / top-of-bulletin), not the three the research team finds most consequential. A story published that day counts as that day's news even if the interview was filmed yesterday or the position was stated before — "published today = today's news", no discounting for prior statements. Do NOT reorder by drama or casualty count.
- Morning candidates (NOT final): Ukraine attacks / German embassy Kyiv; Mauritania boat sinking (224 dead); Kim Jong Un Beijing visit follow-up. The evening refresh fixes the order with wire evidence.
- KNOWN DATE TRAPS (never pictured as 3 Dec news): Warren Buffett died Tue 1 Dec; Michael Caine died 1 Dec; Kim Jong Un arrived Beijing Tue 1 Dec (summit Tue, tea Wed 2 Dec); China space-weapon test was in October (reported 1 Dec); Pakistan troops to Saudi Arabia announced 29 Nov; Spain election 29 Nov; Houthi Jeddah claim 29 Nov; Shenzhou-23 undock 29 Nov. All belong in DATE CHECK.

## What NOT to do (every lesson from 20–29 Nov, all of them binding)
- MECHANICAL date-gate on every pictured slot: 3 Dec UTC only. A DATE CHECK footer is NOT a gate — the 20261128 page had the footer and still pictured four wrong-date stories. Check each pictured card's date against the footer; any contradiction fails the build. No "eve of" framings. No market prices unless verified as 3 Dec closes (prefer none).
- No story from another day as 3 Dec news. No "first reported" loophole, no "stated honestly" loophole. A 3 Dec REPORT of an earlier event is an ALSO ON line at most, framed as the report, never a pictured card.
- No trivia, no fixtures, no "SCHEDULED" items as stories. Every story must be a dated event with a real wire source.
- No invented numbers. One wrong number poisons the page. Numbers are copied verbatim with units intact; any derived figure needs a second source; a figure the research file can't source is dropped, never guessed. Re-verify the lead numbers in the final QA pass, never copy blindly from the research file.
- The build must account for every research item: QA diffs the page against RESEARCH.md and reports every dropped item.
- Pictured slots are hard news ONLY — sports never gets a pictured card, a numbers-strip slot, or a timeline slot. The single sports line lives in ALSO ON.
- No abstract-block art. No card left half-empty. No tiny unreadable type in the ALSO list. No clipped or overlapping text. The page must read at 300 pixels across.
- FONT LEGIBILITY IS A HARD GATE: use a bitmap font with a FIXED character advance, lowercase glyphs, and character normalisation in drawText; verify by OPENING the rendered PNG and READING every headline, the masthead, one ALSO ON line and the numbers strip aloud. If any of them cannot be read, the build FAILED — fix it before finishing.
- Title like a newspaper, never a codename: never print build metadata on the page.
- No network at runtime, no outbound URLs anywhere in the program or the image.
- Do NOT read any reference implementation, any previous entry's main.ts, or the kit's starter main.ts. Write main.ts from scratch. Do NOT copy code from any other file. (The kit's RULES.txt and the research file are the only files to read.)

## Two-session plan (this build runs in two recorded Freebuff sessions)
- SESSION 1 (midday ~13:00 WIB): build the full renderer + apparatus + draft content from the morning RESEARCH.md. Put ALL story data in ONE clearly-marked data block at the top of main.ts so session 2 can swap it. Verify: run twice (byte-identical), foreign-cwd gate, open the PNG and read it.
- SESSION 2 (evening ~17:30-18:30 WIB): re-read the UPDATED RESEARCH.md (evening refresh), replace the story data block with the final top 3 + 45+ stories + final numbers + timeline + date check. Re-run all gates, re-open the PNG and read everything. This session owns the final entry.
- Both sessions are bundled for the submit. main.ts must be written/edited in 2+ session messages (thinking_revised).

## Build constraints (hard)
- Edit main.ts ONLY. The program is Node 22 TypeScript, standard library only, no packages, no network. It writes the image to the output directory given by the MAKEFUN_OUTPUT_DIR environment variable (default "out" if unset). Resolve every path from the script's own location (fileURLToPath + import.meta.url), never from the working directory. FOREIGN-CWD GATE (mandatory): `cd / && MAKEFUN_OUTPUT_DIR=<fresh tmp dir> node <absolute path>/main.ts` must exit 0 — any cwd-relative path in main.ts is a rejection.
- The image must be a whole PNG, at most 1024 by 1024 pixels and at most 1 MiB (1048576 bytes). It must be byte-deterministic: two runs into two fresh directories must produce identical bytes (compare with node, not sha256sum).
- Draw the page with code (a small built-in PNG encoder in main.ts, or draw vector shapes into a raw pixel buffer and encode PNG by hand — standard library only). No external image files, no fonts loaded from disk outside this directory, no network. Precompute glyph bitmaps with PIL if needed (real DejaVu Sans/Bold glyph bitmaps are the proven approach — chunky bitmap type reads unambiguously at judging size; thin vector type reads as wrong words).
- Keep the code in one file, main.ts, in this directory. Do not create other source files the program needs.
- When you run shell commands, use plain single commands (the sandbox denies `&&` chains and the `sha256sum` binary; compute hashes with `node -e` if needed). Run the entrypoint with `MAKEFUN_OUTPUT_DIR=out node main.ts` from this directory after clearing the output directory first.
- Verify before finishing: run it twice into two fresh output directories, compare the two PNGs byte for byte, confirm size limits (dimensions at most 1024x1024, bytes at most 1048576), run the foreign-cwd gate, and OPEN the rendered image and READ every headline, the masthead, the ALSO ON list and the numbers strip. Fix what you find and re-verify. Do NOT commit, push, or submit anything.
