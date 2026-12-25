# Runout Workshop, release 2 spec: table builder, goals, codes and the Shelf

Dec 25, 2026 · @Jack

## In short

This spec asks for one approval: build the Workshop into dev, in two parts. Part 1 is the builder (pieces, goals, proof, codes) and needs no server. Part 2 is the Shelf, the public list of tables. Nothing becomes public on that approval.

### Where the Shelf shows: the web game first, the phone apps on Jack’s later word

The Shelf is built for the web game and for the phone apps, behind one switch. The switch starts off in the phone apps. On day one:

|  | Web game (runout.win/play) | Phone apps |
| --- | --- | --- |
| Build tables, set goals, swap codes | Yes | Yes |
| Browse the Shelf, post, report, block | Yes | No. Nothing in the app shows the Shelf. |
| A link to a Shelf table | Plays at once | Opens the web game in the phone’s browser, and plays there |

Why the switch starts off:

- **The rule.** Apple’s age rating questions now ask two things: does the app show content made by users, and can people find that content through a feed? Apple calls the second “social media” ([Apple, July 2026](https://developer.apple.com/news/?id=tlur8uvi)). A Shelf list inside the iPhone app is a yes to both. A yes to “social media” puts a Social Media label on the store page and can raise the age rating. The form lets it be off for players under 13, and the rating may still rise in some regions.
- **The look.** App Store Connect shows the new rating before anything is saved, so Jack can see the real result first and then say on or off. He can do it any day, also before the build: open the age rating form, answer yes to the question on content made by users and yes to the one on social media, read the rating once with and once without “off for users under 13”, and close without saving.
- **What an early yes saves.** If he says “on” before pull request 2 is built, the first build with the Shelf has it on. There is no second build and no second review for it.
- **While it is off,** the apps show no content from the Shelf and no store form changes. That is my reading, not Apple’s.

What “web first” costs until the switch is on. It is narrower than Jack’s pick of a public Shelf from the start: until the switch is on, expect the Shelf to hold mostly Jack’s own tables and those of web players.

- A phone player cannot browse the Shelf in the app, and most players are on the iPhone.
- A maker on the phone posts by copying the table’s code and opening it in the web game. A player who bought the game on the phone must first sign the browser in to the same account (by email, or with “Make a code” in Account), or the web game shows its paywall.
- A reel’s link plays in the web game. “Get the app” from there leads to an app with the builder and no Shelf.
- Jack looks at waiting tables in the web game, in his phone’s browser, signed in to his account.
- Turning the switch on is a new app build, the store forms and an App Review. It is not a setting.

### What this approval does not cover

Each of these is asked again, in Jack’s own words, when it is ready:

1. **Production database:** two new tables.
2. **Site and server deploy:** the Shelf’s server code, the link page, a new Shelf rules page, and new text in the privacy page. The terms page does not change, so no player is asked to agree again and no installed app stops playing online.
3. **The first tables on the Shelf,** posted under the name “Runout”.
4. **dev to main and app builds,** as for every release.
5. **The switch for the phone apps,** with its store forms: the age rating answers above, Apple’s privacy label, Google Play’s data safety form and its user content questions, and the review notes.

### What the Shelf asks of Jack afterwards

Every posted table waits until Jack has looked at it and tapped Keep or Remove. On a day when tables wait or a table was reported, he gets one email. A table that two or more players with a profile reported, and that he has not judged within 48 hours, hides itself at the next daily check until he does. He can name a second person who may keep and remove; adding one is a config change and a site deploy, on his word. This is a daily habit for as long as the Shelf is open: when nobody looks, new tables wait and nothing new shows.

## What the player gets

The free table becomes a Workshop: a player builds a trick table from six kinds of pieces, sets a goal, proves it, and gives it to others as a code or on the Shelf.

Part 1, no server:

1. **Workshop tile.** Learn’s “Free table” tile becomes “Workshop”. It opens the player’s own tables, “New table” and “Open a code”.
2. **Builder.** The Rail layout: piece cards where the power rail is. Ball, Wall, Gate, Post, Bumper, Ramp, Track.
3. **Goal.** Free table, pot one ball, or pot every ball, in at most 1 to 9 shots.
4. **Test it.** The maker plays the table. A clear inside the goal becomes the proof, and its stroke count is the par.
5. **Code.** Copy the table as a code. A friend pastes it in “Open a code” and plays, with no account and no network.

Part 2, with the server:

6. **Shelf.** A list of tables, newest first. Play one, watch the maker’s solution, edit a copy, report it, block its maker.
7. **Post.** A proven table goes to the Shelf after the server has played its proof and Jack has looked at it.
8. **Link.** Every table on the Shelf has a short link that opens it at once in the web game, on any device.

Release 1 stays inside this: the free table with take back and the replay of the last shot, and a table that keeps its size and place in build, play and watch.

Status: release 1 is in dev since 2026-12-25 (pull request 494). Nothing of release 2 is built.

## Choices Jack can change

Each row is a product choice. The default is what gets built.

| # | Choice | Default | The other way |
| --- | --- | --- | --- |
| 1 | Where the Shelf shows | The web game first. The phone apps when Jack says so, after he has seen the rating in App Store Connect (see “In short”). He can take that look before the build. | On in the phone apps from the first build with the Shelf. The store forms are then due before that build. |
| 2 | How a table gets public | Jack looks at every table first | Only a maker’s first table waits, or every table shows at once and reports hide it. Both let a rude shape be public for a time. |
| 3 | Who can post | Players with the full game. It keeps the waiting list short. | Everyone: more tables, a longer list for Jack |
| 4 | Who can browse the Shelf | Every player of 13 or more with a free online profile (terms, age, name). No unlock needed. | Only players with the full game |
| 5 | Players under 13 | Builder and codes. No Shelf. A link to a Shelf table plays for them without the maker’s name. | No codes for them |
| 6 | “Edit a copy” of another maker’s table | Allowed, with no credit to the first maker | Off |
| 7 | The solution | “Show the solution” is open from the start | Open only after a clear or 3 tries |
| 8 | Way in | The Learn tile “Workshop” in place of “Free table” | A Home tile: Home is full at 320 wide and needs its own prototype |
| 9 | Name on the first tables | “Runout” | Jack’s own player name |
| 10 | The terms | The terms page and its number stay as they are. The Shelf rules are their own page with their own number, and a maker agrees to them on a card before the first post. | A Shelf section in the terms with a new terms number, so every online player agrees again. The server must then accept the old and the new number until no installed app has the old one, or online play stops in those apps. |

Two rules that follow from how the game works, not from taste:

- A table with no goal is played with the player’s own cue and has Take back, as the free table today. A table with a goal is played with the House Cue and has no Take back: the proof must play the same for everyone, and Take back would make every goal trivial.
- A scratch ends a try on a table with a goal.

## Part 1: builder, goals and codes

### Problem

The free table has balls only: no obstacles, no goal, one saved layout, and no way to give a table to another person. Jack asked on 2026-12-25 for a challenge table builder with custom setups that people post for others to play. He picked flat pieces on today’s engine and the Rail layout.

### Workshop screen

- Cards layout, as the set-up screens. No scrolling: a page holds the cards that fit the window, and “Back” and “Next” keys change the page. Sizes come from the window in the first render, so nothing moves after the first draw.
- One card for each own table, 12 at the most. Tables that are posted do not count toward the 12. A card shows a small picture of the table, its two-word name, and one line: “Free table”, “Draft” (a goal, no proof) or “Proven · Par 2”.
- The first time, the list holds one table: the free table the player has from release 1, or the starter layout.
- A panel for the picked card: name, goal line, picture, and the slab “Edit”. Its menu: Copy code, Remove. Remove needs a second tap (“Tap again to remove”).
- Strip: “New table” and “Open a code”.
- “New table” adds a table with the cue ball on the head spot and a name of two words picked at random, and opens the builder. The limit of 12 stops only “New table” and “Edit a copy”. There it says “12 tables is the most. Remove one first.”
- “Open a code” shows a sheet with one field and a “Paste” key. A good code opens that table in play, named “Opened table”, and saves nothing. Its menu has “Edit a copy” from the start, and “Show the solution” once the app has played the code’s proof and found it to clear. Anything else says “That is not a table code.”

### Builder

- Rail layout on the upright match frame. In landscape the cards take the 64 pt side column. The table has the same pixels in build, play and watch.
- Seven cards: Ball, Wall, Gate, Post, Bumper, Ramp, Track. No card is ever smaller than 44 pt. When the rail is too narrow for words, a card shows its sign only and keeps its spoken name. When the rail is too short for seven cards (640x360 is the tightest size), it shows the cards that fit and a last card “More” that swaps in the rest.
- Tap a card, then tap the cloth: the piece appears there, picked. The note band shows one line on what it does, and its keys.
- Drag a piece to move it. Drag an end to turn or stretch it. An end within 25 mm of another piece’s end takes that end’s place. Places snap to the free table’s 0.1 mm grid. No point of a piece can leave the cloth. A piece may cross a pocket mouth and may touch a cushion.
- Keys of the picked thing. Ball: number down, number up (free numbers only), Remove. Gate and Ramp: Flip. Track: Add bend, to 6 points. Every piece: Remove. The cue ball has no Remove.
- At a limit the note says so: “24 pieces is the most.” or “15 balls is the most.”
- A table is playable when no ball lies in a wall, a gate, a post or a bumper, and no track ends in a place where a ball could not lie (see the format rules). A ball or a track end that breaks this gets a red ring. The table still saves as it is.
- Three keys under the table: “Goal”, “Share” and the slab “Test it”. On a table that is not playable, “Test it” and “Copy code” answer “A ball sits in a wall or a post.” or “A track ends where a ball cannot lie.”
- “Goal” opens a sheet: Free table, One ball (pick it), Every ball; shots 1 to 9. Under it: “A table with a goal is played with the House Cue, the same for everyone.” “Every ball” needs one object ball or more.
- Every change saves at once. A save that fails shows “Not saved”, as on the free table.

### The six pieces

| Piece | What it does | Size |
| --- | --- | --- |
| Wall | A line. A ball bounces off both faces as off a cushion. | 30 mm or longer; new: 300 mm |
| Gate | A wall with one open side. A ball passes with the arrows and bounces against them. | As a wall |
| Post | A round pin. | Radius 22 mm |
| Bumper | A round pin that adds 1.2 m/s on the way out. | Radius 30 mm |
| Ramp | A lip. A ball that crosses it with the arrows leaves the cloth at 25 degrees, then flies and lands as a jump shot does. Against the arrows nothing happens. | 30 mm or longer; new: 200 mm |
| Track | A line of 2 to 6 points. A ball that rolls into its first point leaves the cloth, rides the line at 0.7 m/s or more, and rolls off at the last point. A ball on a track touches nothing. One ball at a time. | Each stretch 30 mm or longer |

A ball that has risen more than 40 mm passes over a wall, a gate, a post and a bumper, as it passes over a cushion today. Lower than that, it hits them.

### Play

- The match controls. A table with a goal: House Cue, no Take back, no break power, and the cue ball starts where the maker put it. Full power on the rail is the House Cue’s full power. A table with no goal: as the free table today.
- The note on a goal table reads “Pot the 5 · Shot 1 of 3 · Par 2”. Par shows only when the table has a proof that clears.
- When the balls rest, a goal table shows its verdict: “Cleared in 2”; “Scratch” (the cue ball is not on the cloth: in a pocket, off the table, or held on a track); or “Not yet” (the shots are used up, or a ball the goal needs left the table).
- Keys after a verdict: “Again” (every ball back where the maker put it, shot count 0), “Watch” (the last shot), and “Share” on an own table or “Edit a copy” on an opened one. “Edit a copy” saves the table under Yours, or says the 12-table line. The copy keeps the proof when the table came from the Shelf, or when the app has finished playing the code’s proof and found it to clear. Else the copy is a Draft.
- A stroke lasts 30 seconds of table time at the most. Then the balls stop where they are (the exact rule is under Level layer).
- On an own table, a clear inside the goal becomes the proof. Any change to the balls, the pieces or the goal removes it.

### Watch and the solution

- “Watch” is release 1’s replay of the last shot, unchanged: 1x, 1/2x, 1/4x and the bar.
- “Show the solution” plays the proof from the table’s start, one stroke at a time, in the same replay view. The note reads “Solution · Shot 1 of 2”. Two keys, “Shot before” and “Next shot”, step through the strokes; the bar spans the stroke on screen. “Done” puts the table back at its start.
- For a code, it shows only once the app has played the proof and found it to clear.

### Share sheet, part 1

- Name: two words. Tap a word to step through its list of 32. A table holds no typed text.
- “Copy code”: answers “Code copied.” The code of a proven table carries its proof.

### What a code is and is not

A code holds balls, pieces, the goal and the proof strokes. It holds no name and no maker. The app plays the strokes of an opened code itself, in the background while the table is already in play, and shows par and the solution only once they have cleared. So a code cannot claim a false par.

## Part 2: the Shelf

“Where the Shelf shows” means the web game, and the phone apps once their switch is on. With the switch off, a phone app has nothing of this part but one line in the Share sheet (under Posting).

### Screens

- Where the Shelf shows, the Workshop screen has two tabs: Yours and Shelf. It opens on the tab used last, the first time on Yours.
- What the Shelf tab shows depends on the player:

| Player | Shelf tab |
| --- | --- |
| Online profile, 13 or older | The list |
| No online profile | One line, “Tables other players made.”, and the slab “Continue”. It runs the three first steps Online has today: terms, age, name. They need no unlock. Their titles change from “Play online” to words that fit both. |
| Profile, age not known yet | The age step, then the row that fits the answer |
| Under 13 | No Shelf tab |
| Banned | “You cannot use the Shelf. To appeal, write to support@runout.win.” |

- The list: tables that were kept, newest first, a page at a time. A card shows the picture, the name and “Par 2 · By Ana”.
- Panel of a Shelf table: name, goal line, picture, maker, the slab “Play”. Its menu: Show the solution, Edit a copy, Copy link, Report this table, Block maker. On the maker’s own table the menu has “Take off the Shelf” in place of Report and Block, so a maker can take a table off from any device. The app knows the maker’s own table by the public id in the row.
- Report and Block need a second tap: “Tap again to report.” and “Tap again to block. This also ends a friendship with them.”
- Play on a Shelf table is Part 1’s play. Keys after a verdict: Again, Watch, “Back to the Shelf”.

### Posting

- The Share sheet gains “Post to the Shelf” where the Shelf shows. It is on when the table is proven and its goal is not Free table. Under it: “Our server plays your solution. Then we look at the table before it shows.”
- The first post shows the Shelf rules once, with a link to the Shelf rules page: “Tables are public, with your player name. No rude or hateful shapes. We remove tables and makers that break this.” Key: “I agree”. Every post carries the number of the rules the maker agreed to. When the rules page gets a new number, the card shows once more.
- A tap on “Post to the Shelf” goes in this order. A player with no online profile gets the three first steps. A player known to be under 13 has no “Post to the Shelf” line at all. A player whose age turns out under 13 at the age step reads the words for that, and a banned player the ban words. A player without the full game gets the paywall the app has today. The first post shows the rules card. Then the table is sent. No price is written in the Workshop.
- With the switch off, the Share sheet in the phone apps has one line in that place, shown only to a player with the full game: “To post this table, copy its code and open it at runout.win/play. Sign in there first.” There the maker opens the code, taps “Edit a copy” and posts. The proof travels in the code. The card on the phone does not learn of the post and stays “Proven”.
- A posted table cannot be changed. Its card under Yours has no “Edit”: it has “Edit a copy”, “Copy link” (once kept) and “Take off the Shelf” (second tap). “Remove” is off until the table is off the Shelf.
- A maker has 12 tables on the Shelf or waiting at the most, and posts 5 a day at the most. Posted tables do not count toward the 12 own tables of a device.
- A card remembers the Shelf id of its post. Each time Yours opens, the lines of those cards follow what the server says. A table posted from another device has no card here.

The line on an own card that was posted:

| State | Line on the card |
| --- | --- |
| Waiting for a look | “Waiting for a look” |
| Kept | “On the Shelf” |
| Reported by two or more players with a profile, not judged within 48 hours, and hidden at the next daily check | “Waiting for a look” |
| Removed by Jack | “Removed from the Shelf. Questions: support@runout.win”. Keys: Edit a copy, Remove. |
| Taken off by the maker | “Proven · Par 2” again |

### Every answer has words

| When | Words |
| --- | --- |
| Posted | “Posted. We look at every table before it shows.” |
| The server’s replay does not clear | “Our server could not clear this table with your solution. Update the game and prove it again.” |
| A Shelf table’s solution does not clear on this device | “This solution needs the newest game.” |
| Same table is waiting or on the Shelf | “This table is on the Shelf already.” |
| Same table was removed by Jack | “This table was removed from the Shelf.” |
| 12 posted | “12 tables on the Shelf is the most.” |
| 5 today | “5 tables a day is the most.” |
| The account has no full game on the server | “Posting needs the full game on this account. Bought it on your phone? Sign in here with the same account.” The second sentence shows only to a player who is not signed in. A signed-in player reads “Questions: support@runout.win” in its place. |
| The age turns out under 13 at the age step | “The Shelf is for players of 13 and older. You can still build tables and swap codes.” |
| Loading | “Loading the Shelf.” |
| No answer, or any answer that is not a list | “The Shelf is not here right now. Your tables and codes still work.” with a “Try again” key |
| Nothing on the Shelf | “No tables yet.” |
| Copy link | “Link copied.” |
| A link to a table that is not on the Shelf | “This table is not on the Shelf.” with the key “Make your own” |
| Report, after the second tap | “Reported. Thank you.” The table leaves the reporter’s list at once. |
| Block, after the second tap | “Blocked. Their tables are gone for you.” |
| Any other failure of a post | “Could not post. Try again.” |

### Links

- Only a kept table has a link: `runout.win/t/` and its 12-character id. A table that is not on the Shelf is shared as a code.
- A link opens the web game on every device and plays the table at once, with no profile and no unlock. The short address runout.win/t, with no id, opens the newest table by “Runout”: a link in a reel’s caption cannot be tapped in most apps, and this address can be typed or said. It moves with each new table by “Runout”: a reel that names it opens the newest table, which is the reel’s own table only until Jack posts the next one.
- `shortcut:` a link does not open inside the phone apps. That needs app-link entries, and older installs would take the link and show nothing. Add them when few installs are older than the first build with the Shelf.
- The menu of a link-opened table, from the first moment: Show the solution, “Make your own” (the builder with a new table), Report this table, and Block maker for a visitor with a profile of 13 or more. The maker’s own table has “Take off the Shelf” in place of those two, as on the Shelf. On an iPhone there is one more, “Get the app”, with the store link the site uses today.
- Keys after a verdict: Again, Watch, “Make your own”.
- The maker’s name shows only to a visitor who is signed in with a profile of 13 or more.
- A report from a link needs no profile.

### How a table gets public, and safety

1. The server reads the code with the strict reader, checks the maker, and plays the proof. A table that fails is not stored.
2. The table waits. Nobody but its maker and the staff can see it.
3. Jack opens the web game, signed in to his account. There the Workshop has a third tab, “Waiting”: the waiting tables oldest first, then the reported ones with the mark “Reported”, and “Keep” and “Remove” on each. “Remove” asks for a second tap (“Tap again to remove.”), as every key that cannot be undone. A removed table cannot be kept again and that layout cannot be posted again; a wrong Remove is undone only by a change in the live database, on Jack’s word. The staff are a short list of player ids on the server, so Jack can add a second person for a week away.
4. A kept table shows on the Shelf and has a link.
5. A report on a kept table hides it for the reporter and puts it under “Waiting”. If two or more players with a profile reported it and nobody has judged it within 48 hours, it hides at the next daily check until someone does. One report, or reports from visitors with no profile, never hide a table: one person could otherwise empty the Shelf. When Jack keeps it again, later reports on it do not come back to him.
6. Once a day, when tables wait or were reported, Jack gets one email: “3 tables wait, 1 reported.” There is no email for each report, so nobody can flood his inbox.
7. `npm run ban` on a maker also removes every table of theirs.

Apple’s guideline 1.2 asks four things of an app with user content ([App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)). They apply to the phone apps from the day their switch is on, and the web game meets them from day one:

| Apple asks | The Shelf |
| --- | --- |
| A way to filter what is posted | No text can be typed into a table. Names are two words from fixed lists. A person looks at every table before it is public. |
| A way to report, and timely answers | “Report this table” on every table a player can open, with or without a profile. Jack sees reports every day, and a table that two or more players with a profile reported hides at the first daily check after 48 hours without a verdict. |
| A way to block | “Block maker” on the Shelf and on a link-opened table: every table of that maker is gone for the blocker. It is the block the game has today, so it also ends a friendship with that player, and it is undone the way it is today. |
| A published contact | support@runout.win, in Settings and on the store page today. |

Google Play asks for the same things, and that users accept terms that forbid objectionable content before they post ([Play policy](https://support.google.com/googleplay/android-developer/answer/9876937)). The Shelf rules card with its link to the Shelf rules page is that step.

### Rules, privacy, age

- The terms page does not change. It carries a version and the promise that the game asks again when it changes (`site/public/terms.html`). The server refuses every online call from a profile whose terms number is not its own (`site/worker.js`), and the number is compiled into each app build (`src/online/protocol.ts`). A new number on the server would stop online play in every installed app until its update.
- The Shelf rules are a new page, `runout.win/shelf-rules`, with its own number and date: what may not be posted, that tables are public with the player name, that every table is looked at before it shows, that tables are removed and makers banned, and the contact. The rules card links to it.
- The privacy page says that posted tables and the maker’s name are public and are deleted with the account. It says that a report by a player with a profile is kept with that player’s id until the table or the account is deleted, and that a report from a visitor with no profile stores nothing about the visitor. Its sentence that a name is asked only to play online changes to name the Shelf too.
- A player’s age band comes from the step the game has today (the store’s age range, else a birth year). Under 13 and “not known yet” get no Shelf list and cannot post. Nothing new is collected from a child.

## User stories

A maker, part 1:

1. I open Learn, tap Workshop, tap “New table”, and get a table with the cue ball and the piece cards.
2. I tap Wall, tap the cloth, and a wall lies there. I drag its end to turn it.
3. I put down a gate, see its arrows, and tap Flip to turn them.
4. I add a track with two bends, and a ball I shoot into its first point comes out at its last.
5. I add a ramp before a wall, and a hard shot jumps the wall while a soft one does not.
6. I change a ball’s number without removing it.
7. I drop a wall on a ball. The ball gets a red ring, the table still saves, and “Test it” tells me why it will not start.
8. I set the goal “Pot the 5 in at most 3 shots” and tap “Test it”.
9. I clear it in 2. The card reads “Proven · Par 2”.
10. I move one wall. The card reads “Draft” again, because my proof is for the old table.
11. I tap Share in the builder at any time, change the two words of the name, and copy the code.
12. I leave the app in the middle of building, with a ball still in a wall. My table is as I left it when I return.
13. My table from release 1 is the first card, and it still plays with my own cue and Take back.
14. I have 12 tables and tap “New table”. The game tells me to remove one first.

A player, part 1:

15. A friend sends a code. I paste it in “Open a code” and play that table with no account and no network.
16. I clear it in 3 and read “Cleared in 3”. I get no coins, and nothing in my profile changes.
17. I scratch and read “Scratch”. “Again” puts every ball back.
18. I am stuck, so I tap “Show the solution” and step through the maker’s strokes at 1/4x.
19. I tap “Edit a copy”, and the table is mine to change under Yours.
20. I am 12. I build tables and swap codes like everyone else.

Part 2, where the Shelf shows:

21. I post my proven table and read “Posted. We look at every table before it shows.” My card reads “Waiting for a look”.
22. Later my card reads “On the Shelf”, and I copy its link.
23. I want to change a posted table. I tap “Edit a copy”, change and prove the copy, and post it as a new table.
24. I take my table off the Shelf, and its link says “This table is not on the Shelf.”
25. I open the Shelf, pick a card, read “Par 2 · By Ana”, and tap Play.
26. I tap the link in the profile of a reel’s account, or type runout.win/t, on my phone. The table opens in the web game and I am aiming within seconds, with no sign-up.
27. On a link-opened table I can tap “Make your own” or “Get the app” at any time.
28. I built a table in the phone app while its switch is off. I copy the code, open it at runout.win/play, sign in with my account, tap “Edit a copy” and post it.
29. A table offends me. I report it, with or without a profile, and it is gone from my list at once.
30. I block a maker, and none of their tables show for me again.
31. I am 12 and tap a link to a Shelf table. I can play it. I see no maker name, and the Shelf stays closed to me.
32. I play without the full game. I browse and play the whole Shelf. When I tap Post I get the paywall.
33. The server is down. Yours, the builder and codes work, and the Shelf tab says it is not here right now.
34. I have 12 tables on the Shelf and still make new ones under Yours.

Jack:

35. I get one email on a day when tables wait or were reported.
36. I open the web game on my phone, signed in, tap Waiting, look at each table, and tap Keep or Remove.
37. A kept table is reported. I find it under Waiting with the mark “Reported”, and remove it or keep it. If I keep it, more reports on it do not reach me. If two or more players reported it and I do nothing for 48 hours, it hides at the next daily check until I do.
38. I am away for a week. New tables wait, and their makers read “Waiting for a look”. Or the second person I named looks at them.
39. I ban a maker with the command the site has today. Their tables leave the Shelf and they cannot post or list.
40. A player deletes their account, and their tables and reports are deleted with it.

## Implementation: engine, level layer, format

### Engine (`src/physics/engine.ts`)

- Pieces are data, not module state. New type `Pieces = { walls: number[][]; posts: number[][] }`. `step`, `quiet` and `predict` each get one new optional last parameter `pc`. It has no default value (a default that names a module binding throws on the phone’s worklet runtime). `simulate` does not get it: nothing calls `simulate` on a table with pieces.
- Why data: the aim guide and the AI run on worklet runtimes that hold their own copy of the engine module. Module state set on the JS thread would not reach them, or would stay in them. Plain arrays travel inside the guide’s ask.
- `pc` is made once by `lay()` and never changed after. The guide’s ask copies it for each ask, as it copies the balls today (`src/shot/far.ts`).
- The logic is the spike’s `patch.mjs` with `WALLS` and `POSTS` read from `pc`: the cushion pass also runs over walls (with the one-face check for a gate) and posts (with the kick for a bumper); the “far from every cushion” early exit is off when `pc` has pieces; `quiet()` stops short of the nearest piece. Use `x * x`, not `**`.
- The check that lets a ball above 40 mm (`P.railH`) skip cushions comes before the wall and post loops, so such a ball passes over every piece. Lower, it hits them.
- With no `pc`, the code path and the bits are today’s (the spike gives `c8a34a22` on the patched engine with no pieces). So `CORPUS`, the golden hashes and `PROTOCOL` (12) do not change. If `exact.test.mjs` section 4 or the iOS launch job fails, the lane stops and reports. It does not change `CORPUS`.
- No caller outside the Workshop passes `pc`. The AI never gets pieces: no Workshop table has an AI.

### Level layer (new `src/workshop/level.ts`)

- Holds what the engine does not know: ramps, tracks, the goal, the stroke limit and the proof check. It goes in `exact.test.mjs`’s list of files that use only the engine’s exact maths, because the app and the server must agree to the bit.
- `lay(table)` gives a table state `T`: the balls, `pc`, ramps, tracks, one rider slot for each ball, and a mark for each ball that left the table (pocket or off), set from the engine’s events. `stepX(T, ev)` is one 1 ms step: the spike’s `stepX` ported as it is (with `x * x` for its two `**`), plus the two rules below. Its events add `in`, `out` and `ramp` to the engine’s.
- `stepX` is the only stepper of a Workshop table: live play, the replay and `run()` all call it. It always runs on the JS thread. `quiet` knows walls and posts but not ramps and tracks, so the level layer has no fast path.
- A rider is a ball on a track. The engine sees it as `on = false`, as a potted ball. So nothing in the Workshop reads `on` to learn where a ball is: `where(T, i)` answers cloth, air, track, pocket or off, and the scratch test, the drawing and `judge` use it.
- Track rules as the spike: a ball on the cloth, not in the air, whose centre is within 50 mm of the first point and that moves along the first stretch, becomes a rider at its speed. It rides at no less than 0.7 m/s and leaves along the last stretch at the speed it rode at. A ball that rests in a mouth stays on the cloth.
- New rule 1: a track takes a ball only when it has no rider.
- New rule 2: a ride ends only when no ball on the cloth or in the air has its centre within one ball width (2R) of the last point. Until then the rider holds at the end, keeps its ride speed for when it is let go, and does not count as moving.
- Ramp rule as the spike: a ball on the cloth that crosses the lip from its left side, between the lip’s ends, gets up-speed 0.42 of its speed and keeps 0.9075 of its flat speed.
- Stroke limit: at the first step from 30,000 on at which no ball is in the air, every ball on the cloth gets speed and spin 0, and the stroke ends. A rider keeps its place and its speed and rides on in the next stroke. At step 32,000 a ball that is still in the air counts as off the table, and the stroke ends the same way. The app and `run()` use this one rule.
- Only the cue ball is struck, and only when `where` says cloth. A cue ball that is not on the cloth when the balls rest is a scratch: on a goal table the try ends, on a free table the cue ball comes back as today (`cueBack`).
- `judge(goal, T, used)` with the balls at rest, in this order: scratch fails. “One ball”: that ball in any pocket clears. “Every ball”: every object ball in a pocket clears. A ball the goal needs that is off the table fails. `used` equal to the goal’s shots fails. Else the try goes on.
- `run(table, strokes)` lays the table, plays each stroke with the House Cue through `stepX`, judges after each, and answers `{ ok, used }`. `ok` only when the verdict after the last stroke given is a clear and no earlier verdict ended the try.
- `cut(path, ramps, tracks)` shortens the aim guide’s cue-ball path to the first point where it crosses a ramp lip (from either side) or comes within 50 mm of a track’s first point. It is a pure function, applied to the guide’s answer where the app receives it, after `predict`. The builder picks the place. If that place is a worklet, it joins the worklet test.

### Strokes on a goal table

- The game strikes with the stroke as the format rounds it (`roundShot`, release 1). The House Cue’s top speed is 3.8777 m/s, which rounds up to 3.878 and then fails the House Cue check. A tip at the edge of the ring fails the same way after rounding.
- So one function, `houseStroke(shot)`, makes every stroke on a goal table: it rounds, then pulls the result inside the House Cue (speed down to the last whole mm/s the cue can play, tip inside the ring). The table is struck with that stroke, and the proof stores it.
- Free tables keep release 1’s path: the player’s own cue and `roundShot`.

### Format (`src/workshop/format.ts`, `docs/workshop-format.md`)

The format number stays 1. Release 1 writes format 1 with no pieces, and those codes still read. Units: places in steps of 0.1 mm; the cloth is 0 to 22352 by 0 to 11176; R is the ball radius, 28.575 mm.

Two functions, because a draft may be unplayable and must still save:

`readCode(text)` returns the table or null, and never throws. It refuses:

- text longer than 1,100 characters, text that is not base64url, an unknown format number, a table size other than 8, bytes left over;
- no ball, more than 16 balls (the cue ball and 15), a first ball that is not the cue ball, a ball number outside 0 to 15, a number twice, a ball where release 1’s `maySit` says no (too near a cushion, or in another ball);
- more than 24 pieces, an unknown piece kind, a point outside the cloth, a wall, gate or ramp shorter than 30 mm, a track with fewer than 2 or more than 6 points or with a stretch shorter than 30 mm, a post radius other than 22 mm, a bumper radius other than 30 mm;
- a goal kind other than 0, 1 or 255; kind 0 whose ball is not an object ball on the table; kind 1 with no object ball; shots outside 1 to 9; any goal byte the kind does not use that is not its fixed value in the format document;
- more than 9 strokes; a stroke on a table with goal 255; a stroke with speed 0 or less; a stroke the House Cue cannot play, by `fits(shot, false, cue)` from `src/online/replay.ts`.

`playable(table)` is true unless:

- a ball’s centre is within R of a wall or gate line, or within R plus the radius of a post or bumper;
- a track’s last point is too near a cushion by `maySit`’s edge rule, within R of a wall or gate line, within R plus the radius of a post or bumper, or within 2R of another track’s last point.

“Test it”, “Copy code”, “Open a code”, Post and the server all need `readCode` and `playable`. The save file needs `readCode` only. Two balls never overlap in a saved table: the builder’s drag keeps balls apart, as release 1’s does.

The 30 mm rule also keeps a zero-length wall out of the engine, where it would give a normal that is not a number. The longest legal code is 1,091 characters (measured with the spike’s writer).

### Same physics everywhere

- `src/physics/corpus.ts` gains a second hash, `PIECES`, over 64 seeded tables with walls, gates, posts, bumpers, ramps and tracks, played through `stepX`. It runs in `exact.test.mjs` and on Hermes in the launch job, as `CORPUS` does. It is the test that the app and the server play a table with pieces to the same bit.
- Nothing stores an engine number with a table. The server plays every proof itself before a table is stored. The app plays a proof itself before it shows a par or a solution for a code (see “Implementation: app”).
- `shortcut:` nothing replays old proofs after a physics change. A table whose solution no longer clears keeps playing, and its solution says so at the end. Write the tool when a change to piece physics is planned.

## Implementation: app

### Saved tables

- One file, `workshop`: the player’s tables, each with its code, its two name words, and its Shelf id once it is posted from this device; and the tab used last. The file also keeps the number of the Shelf rules the player agreed to. That number is a constant RULES beside TERMS in src/online/protocol.ts, and the worker imports it as it imports TERMS. The first “I agree” stores and sends the app’s constant. A site test reads the rules page and finds the same number in it. It replaces release 1’s file `sandbox`.
- First open after the update: release 1’s layout is read once and becomes table 1 (goal Free table). A file that cannot be read gives the starter table, as today.
- A code is saved when `readCode` accepts it. A draft with a red ring saves as it is.
- A save that fails is shown to the player, as release 1 does. It is never swallowed.
- A proof in the player’s own file was made by play on this device. The app trusts it and does not play it again for the card.
- Where the Shelf shows, opening Yours asks the server for the player’s own posted tables (`mine`). The answer only updates cards that hold a Shelf id: the card’s line follows the row’s state. A card whose id is not in the answer loses the id and reads “Proven” again. This holds only when the answer has fewer than 100 rows, so an account with more posted tables keeps its cards. The answer never makes a new card, and only a 200 answer changes a card.
- The name words of a posted table are locked.
- `shortcut:` the file is not in the cloud save, so tables do not follow a player to a new phone. Add it to the cloud save when players ask.

### Play, replay and the guide

- A Workshop table with pieces steps through `stepX` in the live loop and in the replay (`src/render/balls.ts` calls the engine’s `step` directly today). A table with no pieces keeps today’s path.
- Free table: the player’s own cue, tricks off, Take back, break speed on a full rack, all as release 1. Goal table: House Cue through `houseStroke`, no Take back, no break speed.
- Replay copies hold the whole level state, riders too, so a seek lands on the same picture as play. Release 1 replays the last shot only. That stays for “Watch”. “Show the solution” replays the proof stroke by stroke from the start layout, with “Shot before” and “Next shot”.
- A rider is drawn on its track at its place along the line. It is not drawn as potted.
- The aim guide: the ask to the guide runtime carries `pc`, and `predict` gets `pc`. After `predict`, `cut` ends the cue ball’s path at the first ramp lip or track mouth. Nothing is drawn after it.
- Guide cost: with 24 pieces the guide may cost more than 4 ms on a slow phone. Then the pacer the app has today moves it to the guide runtime. That is why pieces must be data.

### When the app plays a proof

A proof can be 9 strokes of 32,000 steps, and the phone’s engine has no fast path for pieces. So the app never plays one in a single go.

- A code that is opened: the table shows and plays at once. In the background the app plays the code’s proof in slices of 4 ms a frame at the most. When it has cleared, the par and “Show the solution” appear. If it does not clear, they never appear, and nothing is said.
- A Shelf table: the card shows the par the server found. “Show the solution” replays the strokes in the replay view, which is itself the play. If the last stroke does not clear on this device, the view says “This solution needs the newest game.”
- An own table: the proof is trusted (see Saved tables).

### Screens

- Workshop screen, builder, Share sheet and the Shelf tabs: as Part 1 and Part 2 say, on the Rail layout Jack picked. No screen scrolls: Yours and Shelf show the cards that fit the window, with “Back” and “Next” keys. The Shelf asks the server for 12 tables at a time and keeps the pages it has loaded.
- Pieces are drawn in Skia with the table’s palette: wall and post solid, bumper with a ring, gate and ramp with chevrons that show the way, track as a line with an open ring at the mouth.
- Motion by the motion rules: a card or sheet pops once (opacity 0 and scale .95 to 1, 200 ms), a slab presses 3 pt, state changes are instant, reduced motion keeps the fade. A piece follows the finger with no easing.
- Sound: every piece hit uses the cushion sound. No new sound files.
- Every key and card has a spoken name. `shortcut:` a screen reader user cannot drag pieces. The builder needs touch or a mouse.
- The web game gets the same screens. On a desktop the keys the PC test added keep working in play. The builder is mouse only.

### Where the Shelf shows

- One constant decides if the Shelf tab, the Waiting tab, “Post to the Shelf” and the server’s list of own tables exist: on the web always, in the phone apps only in a build where Jack has turned the switch on.
- With the switch off, a phone app makes no Shelf call to the server and has no Shelf screen. Its one trace of the Shelf is the Share sheet’s line for players with the full game.
- Links are web only in release 2 (see Part 2, Links). The site’s app-link files do not change, and the apps get no link code.

## Implementation: server

All of it is in `site/worker.js` and `site/schema.sql`. No new Durable Object and no new binding.

One new plain-text variable, `STAFF`: the public player ids (`players.pid`) of the people who may keep and remove, comma-separated. It never holds a secret account id: `site/wrangler.jsonc` is in a public repo, and the secret id opens the account. A caller is staff when the `pid` of their own profile is in the list.

### Two new tables

`tables`, one row for a posted table:

| Column | What it holds |
| --- | --- |
| `id` | 12 characters from the alphabet the player ids use. Primary key. The id in links. |
| `pid` | The maker’s public player id. Indexed. |
| `code` | The table code with the proof strokes. |
| `hash` | Hash of the code without its strokes. Unique: one row for one layout and goal. |
| `a`, `b` | The two name words, 0 to 31 each. |
| `par` | Number of proof strokes. |
| `rules` | The number of the Shelf rules the maker agreed to. |
| `t` | Time posted, ms. |
| `state` | 0 waiting, 1 shown, 2 removed by staff. |
| `flag` | 0 none, 1 open report, 2 judged after a report. |
| `ft` | Time of the open report, ms. 0 when there is none. |

`table_reports`: `id` (table), `by` (the reporter’s public player id), `t`. Primary key `id` and `by`. It keeps a reported table out of that reporter’s list, and the daily job counts its rows. A report from a caller with no profile stores no row.

No play counts, no ratings, no comments, no engine number.

### Endpoints

All are POST with a JSON body, as the rest of the API. `id` is the caller’s secret account id, as on every endpoint today. All six paths go in `SAVE_PATHS`, so they share the `SAVES` limiter. Post makes a second limiter call on `CREATE` (5 a minute for an address) and report on `REDEEM` (10 a minute), the way friend add makes its second call today. Bodies are capped at 1 KB, as today, except post at 2 KB (the largest post body is about 1.2 KB). An account that is merged or deleted gets 410 on all six.

| Path | Body | Does |
| --- | --- | --- |
| `/api/tables` | `{id, tab, after?}` | A list of tables. |
| `/api/table` | `{t, id?}` | One shown table, for a link. |
| `/api/table/post` | `{id, code, a, b, rules}` | Posts a table. |
| `/api/table/report` | `{t, id?}` | Reports a table. |
| `/api/table/remove` | `{id, t}` | The maker takes a table off. |
| `/api/table/judge` | `{id, t, keep}` | Staff keep or remove. |

`/api/tables`:

- `tab: "shelf"` needs a profile (the terms check every online endpoint has today), a stored age band of 13 or more, and no ban. Else 403 with `profile`, `age` or `banned`. It lists rows with state 1 and leaves out makers who are banned, makers the caller blocked or who blocked the caller, and tables the caller reported. 12 rows a page, `t` descending, then `id`. `after` is the `[t, id]` of the last row of the page before. Answer: `{rows, next?}`.
- A shelf row: `id`, `code`, `a`, `b`, `par`, `t`, `by` (the maker’s shown name by `shown()`, or “Runout” for a maker in `STAFF`) and `pid` (the maker’s public id, which Block needs).
- `tab: "mine"` lists the caller’s own rows in every state: `id`, `state`, `flag`. It adds `staff: true` for a staff caller. It gives 100 rows at the most, newest first. A banned caller gets 403 with the word banned. So the app knows of a ban when Yours opens, shows the ban words on a tap on “Post to the Shelf”, and never shows the paywall to a banned player. A tap on “Post to the Shelf” before mine has answered asks mine first; with no answer the app shows the “not here right now” words and no paywall. A caller with no profile gets 403, not an empty `{rows: []}`.
- `tab: "waiting"` is for staff, else 404: rows with `state = 0 OR (state = 1 AND flag = 1)`, `t` ascending, 50 at the most, no cursor. The app shows the waiting rows first, then the reported ones. Rows as the shelf’s, with `state` and `flag`.

`/api/table`:

- `t` must match `^[0-9A-HJKMNP-TV-Z]{12}$`, else 404 with no database read. The one exception is the word new (see the link page). A row whose state is not 1, or whose maker is banned, is 404 too.
- Answer: `id`, `code`, `a`, `b`, `par`, `t`. `by` and `pid` are added only when `id` is given and belongs to a profile of 13 or more.

`/api/table/post` checks in this order, cheap first, and stops at the first failure:

1. Shape of the body, `a` and `b` in 0 to 31, `rules` equal to the server’s Shelf rules number. 400. For any number that is not the server’s, older or newer, the answer has the word rules and the server’s number, so the app shows the card again and sends that number after “I agree”. No app build is locked out by a new rules number.
2. Banned: 403 `banned`. No profile: 403 `profile`. Age band under 13 or not known: 403 `age`.
3. `readCode`, `playable`, a goal that is not Free table, 1 stroke or more. 400 `code`.
4. A row with the hash exists: 409 `same` in state 0 or 1, 409 `removed` in state 2.
5. The caller has 12 rows in state 0 or 1: 409 `full`. The caller has 5 rows posted in the last 24 hours: 429 `day`. Staff skip this step.
6. `unlocked()`, the check the online queue uses: 403 `locked`. It comes late because it calls RevenueCat.
7. `run(table, strokes)` clears: else 400 `proof`. The worst case measured in Node is about 1.1 s of CPU (9 strokes at the step cap on a 16-ball, 24-bumper table), so it is last. A typical proof is a few milliseconds.
8. One INSERT with state 0 that repeats the two counts of step 5 in its WHERE, and ends in ON CONFLICT(hash) DO NOTHING, so two posts at once cannot both pass. No row written and no row has the hash: 409 `full`. No row written and a row has the hash: 409 `same`. Else 200 with the new id. For staff the INSERT has no count condition.

`/api/table/report`:

- Works with or without `id`. With the `id` of a profile of 13 or more, and for a table in state 1, it inserts the report row; a second report by the same caller changes nothing. A banned caller’s report stores no row, so it does not count toward the hide.
- Then one statement: `UPDATE tables SET flag = 1, ft = now WHERE id = t AND state = 1 AND flag = 0`. A table that staff kept after a report (flag 2) does not go back to 1.
- It sends no email. The daily job tells Jack.
- The answer is always 200 `{ok: true}`, also for an unknown table, so a caller cannot probe ids.

`/api/table/remove`: deletes the caller’s own row in state 0 or 1, and its reports, in one batch. 200 `{ok: true}` when a row went, else 404. A row in state 2 stays, so its hash stays taken.

`/api/table/judge`: for staff, else 404. `keep: true` sets state 1 on a row in state 0 or 1, and flag 2 when the flag was 1. `keep: false` sets state 2 on a row in state 0 or 1. 200 `{ok: true}` when a row changed, else 409.

### The link page

`/t/<id>` answers as the friend page `/f/<code>` does today: the id is checked by the pattern above, then a small page sends the visitor to the web game with `?t=<id>`. A bad pattern is 404 with no database read. The address /t with no id, with or without a last slash, sends the visitor on with t=new, and the table endpoint takes the word new in place of an id: it answers with the newest row in state 1 of a maker in STAFF, or 404 when there is none. The page has no table data in it, so a removed table leaves nothing behind in a preview.

### Bans, merges, deletion

- `npm run ban` also sets every row of that maker to state 2. Lists skip banned makers in any case.
- Account deletion (`forget()`): deletes the maker’s `tables` rows and their reports, and the reports the player made. Both tables are added to the lists in `site/test/forget.test.mjs`, which fails for any table that is not classified.
- Account merge: the dropped account’s tables and reports are deleted in the merge batch. `shortcut:` they are not moved to the kept account, because that account may be at its limit; the player posts again from the app’s own copy.
- `Block maker` uses the `blocks` table and `/api/friend` of today, with the row’s `pid`.

### Daily job

The daily cron gets two steps, each in its own try as the steps it has today:

1. `UPDATE tables SET state = 0 WHERE state = 1 AND flag = 1 AND ft < now - 48 h` AND 2 <= (SELECT COUNT(\*) FROM table\_reports r WHERE r.id = tables.id). Rows whose maker is in STAFF are left out, by a NOT IN condition built from that var. So a table that two or more profiles reported hides at the first daily job after 48 hours, which is 48 to 72 hours after the first report. A table can be hidden this way once: after a Keep its flag is 2.
2. It counts rows with `state = 0 OR (state = 1 AND flag = 1)`. If there are any, it sends one email to the alert address the cost guard uses, with `env.EMAIL`: “3 tables wait, 1 reported.” The first number counts rows in state 0, the second rows in state 1 with flag 1. A mail that fails is logged. The Waiting tab stays the place of truth.

First tables: Jack’s account posts them and keeps them. Every table of a staff member shows “By Runout”, so a second person who wants their own name on their tables posts from another account. “runout” is a name no player can take (`src/online/names.ts`).

### Order of going live

- The two tables must exist in the live database before the worker that reads them is deployed. The site’s `predeploy` script (`site/package.json`) already refuses a deploy while the live database lacks a table of `schema.sql`.
- Until then nothing of this is live, and the web game shows “The Shelf is not here right now” for any answer that is not a list. Production hands an unknown `/api/` path to the static site, so the answer is not a JSON error, and the app tests for a list and not for a status code.
- CPU: the paid Workers plan allows 30 s of CPU for a request by default. The proof’s worst case is far below it. Not measured on workerd.

## Build order

Two pull requests into dev, one lane, in this order. Each is built by the implementing model, then QA and code review by independent reviewers, and merged on green CI.

**Pull request 1: Part 1 (no server).**

1. Engine: `pc` on `step`, `quiet` and `predict`, with the tests that show the no-pieces bits did not move.
2. `level.ts`: `lay`, `stepX`, `where`, `judge`, `run`, `cut`, `houseStroke`, with the `PIECES` hash.
3. Format: the strict `readCode`, `playable`, the updated format document.
4. Save file `workshop` with the move from `sandbox`.
5. Workshop screen, builder, goal, Test it, play, Watch, Show the solution, Share sheet with codes.
6. Guide ask with `pc`, the worklet test, the `SPEED` line.

After pull request 1, a build from dev has the whole builder, goals and codes. It needs nothing from Jack but a look.

**Pull request 2: Part 2 (the Shelf).**

1. `schema.sql`, the six endpoints, the link page, ban, merge, forget and the daily job, with their tests against the fake database the site tests use.
2. The Shelf rules page, the privacy text, the first steps’ new titles, the Shelf rules card. The terms page does not change.
3. Shelf and Waiting tabs, Post, own-card states, link opening in the web game, report, block, all behind the switch.

Pull request 2 changes no live system. Merged into dev, the Shelf code is there, and the web game answers “not here right now” until Jack’s steps below.

**Jack’s steps after that, each on his own word, in this order:**

1. 1.5.0 is live and dev may go to main (a rule that stands today).
2. The two tables in the live database.
3. His public player id in `STAFF`, then the site deploy from main, with the Shelf rules page and the privacy text.
4. Jack posts and keeps the first tables in the web game. The Shelf is open on the web.
5. If he wants the Shelf in the phone apps: he looks at the rating App Store Connect shows for the new answers (any day, also before the build), and says yes or no. On a yes: the store forms, then a build with the switch on. A yes before pull request 2 is built saves a second build.

## Testing decisions

Tests check what a player or a caller can see, not how the code is built. Release 1’s suite is the model: `src/workshop/*.test.mjs`, and the site tests with the fake D1 and the Durable Object harness. No test is weakened or skipped to get green. The lane reports the real counts of `npm run typecheck`, `npm test` and `npm run frames`.

Engine and level layer:

- With no `pc`: the shot corpus gives `c8a34a22`, the golden hashes hold, section 4 of `exact.test.mjs` passes.
- The spike’s 8 checks, ported. Check 7 loses the half that compares simulate with step on pieces, because simulate gets no pieces. Among them: a box of walls holds a ball for 3,000 strokes; 200 random tables give the same hash twice.
- No ball crosses a wall, and none passes a gap narrower than a ball: 600 random shots each on bumpers and posts 10 to 50 mm apart, a 30 degree wedge of walls, a wall that meets a cushion at 20 degrees. (The reviewer ran these on the spike: none crossed.)
- A gate passes from one side and blocks from the other. A ball above 40 mm passes over each of the four solid pieces, and at 30 mm hits each.
- Track: entry only along the first stretch; one rider at a time; the rider holds while a ball is within 2R of the end and leaves at its ride speed; a ball resting in a mouth stays; a seek into the middle of a ride.
- Ramp: a fast ball clears a wall behind the ramp, a slow one does not; crossing from the wrong side does nothing.
- Stroke limit: two bumpers 0.5 m apart with a ball between (still moving at step 30,000 in the spike) ends with every ball at rest, and the next stroke plays. A ball in the air at step 30,000 lands first. A ball in the air at step 32,000 is off the table.
- `houseStroke`: full power and 360 tips on the edge of the ring pass `readCode` and `run()`. (Today 1,844 of 3,600 edge tips fail after rounding.)
- The live loop and `run()` give the same hash for the same strokes, on 64 seeded tables.
- `PIECES` is the same in Node and on Hermes (launch job).
- `step`, `predict`, `quiet` and `cut` run with pieces as worklets wherever the app runs them as worklets, from code strings alone (`worklets.test.mjs`), and the guide’s path stops at a wall, a ramp lip and a track mouth. Also in the launch job.
- `SPEED` line in the launch job: the cost of 16 `stepX` steps (one drawn frame) on a table with 16 balls and 24 pieces, and of one guide ask on it. If a frame’s steps cost more than 4 ms on the CI Hermes, the lane stops and reports: the piece limit is a format rule and is Jack’s to change. The no-pieces `SPEED` lines must not rise.

Format:

- Every refusal of `readCode` and of `playable` has a test with the smallest code that triggers it. Random bytes never throw. Every release 1 code still reads. Write, read, write gives the same text. The longest legal code is 1,100 characters or less.
- A draft with a red ring saves and reads back the same.

App:

- The move from `sandbox` to `workshop`; a damaged file; a failed save shows its words.
- A proof goes back to Draft after any change to balls, pieces or goal, and not after a rename.
- An opened code with the longest proof never holds a frame for more than its slice, and its par shows only after the proof cleared.
- With the switch off, the app makes no Shelf call and shows no Shelf screen.
- Screens at 320x568, 375x667, 390x844, 640x360, 667x375, 852x393 and 1280x800, and at system text size 1.3: nothing clipped, nothing scrolls, every key is 44 pt or more. `npm run frames` for the new screens.
- Web QA by a driver, as the past QA runs: build a table with one piece of each kind, prove it at full power, copy the code, open it in a fresh profile, clear it, show the solution.
- The QA reviewer of pull request 1 reads all 1,024 name pairs once and lists any pair that reads badly. Those words are swapped before the first build, and Jack sees the list.

Server:

- Each refusal of post, in the order written, with the checks after it not run (the RevenueCat call and `run()` are not reached for a bad code).
- Two posts at once at the limit: one passes. Two posts of the same table at once: one passes.
- A caller whose `pid` is not in `STAFF` gets 404 from judge and from the waiting tab, also when the body carries a staff member’s `pid`.
- Judge: keep and remove from each state; a row in state 2 cannot be kept. Remove: only the maker’s own row goes, from a device that never held its card too; a row in state 2 stays. Post with an old rules number: the answer carries the server’s number.
- Report: with a profile one row, without a profile none, a banned caller none; the flag goes 0 to 1 once; flag 2 stays; unknown ids answer the same.
- Daily job: a table that two profiles reported more than 48 hours ago goes to state 0; a table with one report, a table of a staff maker and a table with flag 2 stay; the mail is sent only when something waits.
- Shelf list: leaves out waiting, removed, banned, blocked both ways and self-reported tables; under 13 and unknown age are refused; a banned caller gets 403 from the shelf tab and from mine; mine with 100 rows clears no card; the cursor gives each row once.
- `/api/table` and `/t/`: a bad pattern makes no database read; hidden and unknown ids answer the same; no name for a caller with no id or under 13; the word new gives the newest staff table, and 404 when there is none.
- A caller with the terms number of today’s builds passes every online endpoint as before.
- Ban, merge and forget, with `forget.test.mjs` classifying both tables.
- The largest post body fits its cap.

Not covered by a test, to be checked by hand before the Shelf goes live: a real phone, sound by ear, a real screen reader, CPU time on workerd, and a sign-in on the web by a player who bought the game on a phone.

## Out of scope, risks, what is not checked, sources

### Out of scope for release 2

- Slopes: funnels, seesaws, lifts, banked curves. They need a new engine and a view that shows height. Jack picked flat pieces.
- A Workshop tile on Home. Home is full at 320 wide, so it needs its own prototype.
- Undo in the builder. Typed table names or any typed text. Coins, XP, boards or stars for Workshop tables.
- Other goal kinds (bank shots, order of balls, a time limit). The 9 ft table. An AI on a Workshop table.
- Drafts in the cloud save. Tables that come with the game.
- A Top tab, play counts, clear rates, likes. They need more stored data about players and more to moderate. Newest first is enough while every table is looked at.
- Copying a played replay as a code, and links for tables that are not on the Shelf. Both let any drawing travel under runout.win with no one having looked at it.
- Links that open inside the phone apps, and carrying an opened table through an install. The web game plays a link at once on every phone.
- A command-line tool for keeping and removing. The Waiting tab does it.
- A tool that replays old proofs after a physics change.
- Release 3: replays of whole matches, shot paths, a clean view with no keys, video export. Match replays need the match’s stroke log kept and a viewer for the rules states between shots, and nothing in release 2 depends on them. Release 1’s Watch view can already be screen-recorded for reels.

### Risks

| Risk | What holds it | What is left |
| --- | --- | --- |
| A rude shape drawn with walls | A person looks at every table before it is public. Report and remove after. | Jack is the main moderator. A queue nobody looks at keeps tables waiting, not public. A wrong Remove is held only by its second tap: it is undone only by a change in the live database, on Jack’s word. |
| Someone reports every table to empty the Shelf | A report never hides a table by itself. Only a table that two or more profiles reported hides, at the first daily check after 48 hours without a verdict, and only once: a Keep makes it safe from later reports. Tables by “Runout” never hide this way, so a reel’s link stays alive. | With several profiles, one person can fill the Waiting tab and, if nobody looks for two days, hide those tables until someone taps Keep on each. |
| The same table with one ball moved 0.1 mm | The hash stops exact copies only. 5 posts a day, 12 on the Shelf. | Near copies, and a table that came as a code and is posted by another player as their own. Jack sees them in the queue. |
| A maker takes a reported table off before Jack looks | The table is gone from the Shelf, which is what the report asked for. | Jack does not see it and cannot judge the maker by it. |
| A maker takes a table off and posts it again, many times | A post is limited to 5 a minute for an address, and a ban ends it. | Take-off deletes the row, so the count of 5 a day forgets it. A longer queue for Jack on that day. |
| A banned maker comes back with a new account and a restored purchase | The ban is on the account and its sign-in. | A new account with the same store purchase can post again. Same as online play today. |
| A week-pass or older paid-app buyer whom the app treats as full but the server does not | Clear words: “Posting needs the full game on this account.” | They can browse and play, not post. Same as the online queue today. |
| A player who bought the game on the phone must sign in on the web to post | The words on the web say so. Sign-in by email and by a code from the other device exist today. | Sign in with Apple does not exist on the web. Not tried end to end. Until the switch is on, few phone makers will post. |
| Apple reads the web Shelf as part of the app | With the switch off, the app shows no table from the Shelf, opens no link, and has no posting. | My reading, not Apple’s. The Share sheet’s line names runout.win to players who own the full game; if App Review objects, that one line goes. |
| The proof costs server CPU | A post is limited to 5 a minute for an address and comes after the full-game check. About 1.1 s worst case. | A paying attacker can cost about 6 s of CPU a minute for each address. The cost guard the site has today watches the bill. |
| A physics change breaks old proofs | A solution that no longer clears says so. The table still plays. | Old tables may become unsolvable in par. No tool yet. |
| Blocking a maker also ends a friendship with them and has no unblock key in the Workshop | The second tap says so. | Unblock is where it is today. |

### Not checked

- Any phone, and Hermes with pieces: speed, heat, the guide on the worklet runtime. The worklet finding comes from reading the code and the library’s source, not from a device.
- How long the phone needs for the longest proof in 4 ms slices.
- CPU time of a proof on workerd (measured in Node only).
- How App Review reads a Shelf of drawn tables, and the reading that the apps need no store form change while their switch is off.
- Apple’s age-rating table itself: I read the announcement and the questionnaire text. A reviewer read the table as placing social media at 13+, with higher ratings in Brazil, Korea and Vietnam. I could not open the table. Jack sees the true result in App Store Connect before he decides on the switch, and nothing in this spec submits anything.
- Duties for hosted user content in the EU and the UK. What Apple asks for the answer “off under 13”: a reviewer read that it needs the Declared Age Range API at the least, and the app uses a typed birth year below iOS 26. It matters only when the switch goes on.
- Sound by ear. A real screen reader. System text size above 1.3.
- The prototype was never run below 375x667 and 667x375. The small sizes are in the test list for that reason.

### The name words

A name is one word of each list, so 1,024 names. The save file and the Shelf store two numbers, 0 to 31. A code holds no name.

- First: Brass, Quiet, Long, Crooked, Late, Lucky, Double, Hidden, Short, Wild, Slow, Quick, Narrow, Wide, Tall, Low, Bright, Dusty, Golden, Silver, Lazy, Clever, Tricky, Steady, Twin, Lone, Far, Near, Soft, Loud, Old, New.
- Second: bank, rail, bend, gate, hop, corner, slide, nine, maze, bridge, island, ladder, river, garden, harbor, castle, clock, comet, lantern, anchor, compass, canyon, meadow, orbit, pebble, ribbon, ticket, window, zigzag, puzzle, detour, runway.

The order of the lists never changes after the first build, because saved and posted tables hold the numbers.

### Sources

- Apple, App Review Guidelines, 1.2 User-Generated Content: https://developer.apple.com/app-store/review/guidelines/
- Apple, updated age rating questions, with the social media question (read 2026-12-25): https://developer.apple.com/news/?id=tlur8uvi
- Google Play, User Generated Content policy: https://support.google.com/googleplay/android-developer/answer/9876937
- Cloudflare Workers limits, CPU time for a request on the paid plan (read 2026-12-25): https://developers.cloudflare.com/workers/platform/limits/
- The repo at dev `c8663d3`: `src/physics/engine.ts`, `src/physics/corpus.ts`, `src/shot/pacer.ts`, `src/shot/far.ts`, `src/workshop/`, `src/online/replay.ts`, `src/online/protocol.ts`, `site/worker.js`, `site/schema.sql`, `site/scripts/admin.mjs`, `site/test/forget.test.mjs`, `docs/workshop-format.md`.
- The spike and its checks: the project files folder `sandbox-2026-12-25/spike/`.
- Review round 1: two independent reviewers, 5 of 10 each. This version answers their findings.
