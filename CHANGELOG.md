# Changelog

Copero99's version numbers go up in the middle for new features and at the end for fixes.

## 1.3.0

### Wikipedia theme
- A new theme in Theme & font: Wikipedia. It dresses the whole page like Wikipedia: a white page (Wikipedia's night colours in dark mode), thin grey borders, square corners, serif titles, blue links, and Wikipedia's grey and blue buttons. The panel's tabs look like an article's Read and Edit tabs. Pick another theme and all of it goes away.
- When a career ends, the save window shows it as a Wikipedia footballer article instead of the Icon card. Careers in the Hall of Fame open the same way.
- The article has the parts a real one has: the opening paragraphs, the club career club by club (loans and returns too), the international career, playing style, statistics tables, honours, references and categories. A part with nothing in it is left out.
- Everything in it comes from your career. Copero has no birthdays, so the birth date is made up from the career, and the references say they are placeholders.
- The infobox shows Copero's own shirt, the one on the Icon card: your name and number on the back, in your main club's colours.
- It follows Copero's light and dark mode. On a phone the infobox sits above the text and the tables scroll sideways in their own box.
- New careers save a little more for the article: loans, national team spells, a keeper's clean sheets, how the career ended, and each season's league place, lost finals, Ballon d'Or place and manager. Older Hall of Fame careers still open as articles, without those parts.
- Names in the article are links: clubs, leagues, cups, awards such as the Ballon d'Or, national teams and countries. Each is linked once in the opening and once in the body, and always in the infobox, tables and honours. A link opens a small page in the same window (a club's Hall of Fame players and honours, an award's Hall of Fame winners), and "Back" returns to the article. Another saved career opens its own article.
- Places and people the game knows nothing about, like a birthplace or a manager, are red links, as on Wikipedia. They open a "no article" page. Edit and View history explain there is nothing to edit.
- The text reads more like a real biography. The wording changes from career to career, and it picks out the seasons that mattered: titles, lost finals, promotions, a Ballon d'Or place, the manager at the time. Great careers get a Legacy part. It never claims anything your career didn't do.
- A new Early life part: the city he was born in (a real one in his country), his family, how he started playing, the club he supported as a boy and the academy he joined. It's made up from the career, always the same for the same career, and the references say so. Without a country it leaves the birthplace out.
- The end-of-career window has a third button, View in Hall of Fame. It saves the career and opens it the way the Hall of Fame shows it. A career that's already saved just opens.
- Hovering in the article shows the browser's own labels, as on Wikipedia, not Copero's. The medal row had one by mistake.

### Phones and touch screens
- Your career totals (games, goals, assists) at the top of the card now show on phones too. Copero hides them on small screens. They fit even with seven-figure numbers.
- On a touch screen the season table's rows stay tall enough to tap an age. A long career scrolls instead of squeezing into tiny rows, and the newest season stays in view.
- Long names no longer end in "…" with no way to read them. Club names in the league table, the season window, the Ballon d'Or votes, the pop-ups and the Hall of Fame card now wrap or shrink to fit. Long names on the shirt are printed smaller.
- The league table keeps its wins, draws and losses on the narrowest phones. The text gets smaller instead.
- Buttons, tabs, arrows and the × are easier to hit on a touch screen. Each one takes taps from a little around it.
- Pop-ups wait behind an open window instead of covering it, and their timer pauses until you close it. This works the same on a computer.
- Club offer cards have a small (i) on touch screens. Tap it to read the role, the fee and what the League, Continental and World levels mean, without signing for the club.
- On phones the offer cards show those levels as numbers (L4 C2 W1) in bigger letters, and the role label is bigger too.
- With a phone on its side, the totals row steps aside so the season table has room for more rows.

## 1.2.1

### Season history
- Your place above the league table is now the button that opens your season history. The small chart button next to it is gone.
- The history opens on the club you play for: its places in your league, season by season, with points and goal difference.
- A search box finds any club from your league tables, by part of its name or a few of its letters, with its crest. The × takes you back to your own club.
- The places chart looks like Football Manager's league history: a thin line, the place over every point, and a line for each season. Hover a point (or tab to it) to see the club, the place, the league, the points and the goal difference.
- More tabs: every league place of your career, the seasons you won trophies, promotions and relegations, and your records (best and worst finish, points and goal difference).


### Smoother careers
- Choosing a card and watching the season play out is quicker, and the page no longer freezes for a moment when a season lands. On a slow computer the longest freeze went from about 0.8 seconds to 0.3.
- A long career no longer gets slower towards the end. Seasons past age 39 used to make the season table lag more and more.
- Fixed a hidden error that could happen when the panel opened before its curve chart was drawn.

### League tables
- Tables feel more like real seasons. Clubs keep most of last year's form, so the order changes a little each year instead of being reshuffled, and a club that just came up usually fights to stay up.
- The same giant no longer wins the league almost every year. Bayern and PSG still win most titles, but long title runs get harder, and a small club no longer wins a top league out of nowhere.
- How a club finishes now slowly changes its standing in the league, for every club in your table, not only yours.
- Each club in the table shows five small bars for its standing. Hover them to see its league, continental and world standing.
- A club that wins the Conference League no longer gets moved down to the Europa League when its league place was the Champions League.

### Your league place
- The place pill above the table shows whether you went up or down since last season.
- A new button next to it opens your league places over the whole career: a chart by age (broken where you changed league), your titles, best and average place, and every season as a row.

### Positions
- Older players now change position little by little, more often the older they get, and less often if they're world class. A winger usually moves up front or into the middle, not always to central midfield.
- A position change can now be undone: a new club or a new manager may move you back to your old position, but not right after the last change.

### Smaller fixes
- Hovering one of the script's own trophies (Conference League, Golden Ball) no longer shows Copero's label of the trophy next to it at the same time.
- The dot on a club card now always has a hover text: your role there and how much you'd play, then the fee and contract.
- New backgrounds for the competition cards in the Living world (the Champions League one is unchanged), and calmer moving lines behind your club.

## 1.2.0

### Living world and table
- Your league season (who won it, your points and how far behind you were) now sits at the top of the league table, under your place. The Club season column lists only the cups and the continental competitions.
- Every competition in the Living world has its own card: stars for the Champions League, orange lines for the Europa League, a green swirl for the Conference League, and designs for the Libertadores, Sudamericana, Club World Cup, World Cup, Euro, Copa América, the domestic cups and the awards.

### A more believable world
- Relegated clubs now go down and promoted clubs come up in every league, every season. Before, only your own club ever moved, so a relegated team was back in the top flight the next year.
- A club that wins a continental cup keeps the place its league gave it. A Bayern that finished in the Champions League places no longer gets moved to the Europa League for winning it the year before.
- The biggest clubs still have bad years, but they fall less far, so Real Madrid or Barcelona in the Conference League is now very rare.
- Golden Boot winners score what real top scorers do, between about 30 and 42 league goals.
- Looking back at a past season no longer says "Career over", and the moves column shows the moves of the season you're looking at.

### New names
- Boost is now called Career, and Vanilla is now Classic. Your rolled talent works just as before.
- The panel's first tab is now called Overview.

### Character traits (Career)
- A Career roll can now come with character traits, rolled like the playing traits. Each has a good and a bad side, and its own strength: Model pro or Party animal, Mr Reliable or Streaky, Clutch or Bottler, Durable or Fragile, Globetrotter or Homesick, Ambitious or Content, Loyal or Mercenary, Versatile or One position, Media darling or Low profile. Most careers get one or two, and some get none.
- They do what their names say. A Model pro feels less of every drop and never ages badly, a Streaky player has wild seasons, a Clutch player impresses Ballon d'Or voters, a Homesick one struggles abroad, an Ambitious one hears from bigger clubs, a Loyal one gets kept when the contract runs out, and a Media darling is worth more.
- The sealed scouting report never gives a number. It's a short file of what the scouts noticed, and it adds a line every couple of seasons.
- Hover over a trait in the opened report to see exactly what it does.
- Three new Hall of Fame traits: Clutch (a Clutch player with a World Cup or continental title), Model pro (a Model pro who played past 36) and Unfulfilled (a world-class potential, and a best of 80 or less).

### Seasons that look real (Career and Sandbox)
- Your OVR now means what it means in EA FC. Every club has a real strength, the average rating of its best eleven.
- Your role and games are Copero's, so a card that makes you a starter keeps its word, and a season on the bench is still 5 to 14 games. How many minutes those games mean follows your role and your club.
- Goals and assists come from minutes, not games. Strikers score more than wingers, and great players score a lot more than good ones. Weaker leagues give more goals, and some seasons go much better or worse than expected.
- Goalkeepers concede and keep clean sheets according to how strong their club is.
- League titles and cups go to the strongest clubs about as often as in real football. The best club in a league wins it about half the time, and a great player lifts their club's chances without guaranteeing anything.
- National team call-ups work like real ones. Being at your country's level is no longer a sure call-up: a player as good as Spain's 20th-best is picked about four times in ten, and each country has its own bar. Young players get the benefit of the doubt, and once you're in the squad you tend to stay.
- The Golden Glove is a race for the most league clean sheets, like the Golden Boot, so it goes to the keeper of a club that concedes little rather than to whoever has the highest rating.
- Golden Boot rivals score as many as the real winners of the last ten years.

### Market value
- Market value now works like Transfermarkt's, in every mode. It depends on your OVR, age, position, league, club, contract and how your last season went: minutes, goals, a league title, playing in Europe, and awards.
- Clubs have budgets (Career and Sandbox). A club only comes in for you if it can pay the fee your club asks, so the richest leagues sign the most expensive players. Once your contract runs out, you can leave on a free.
- Hover over a club card's role to see the length of the contract and the fee.

### Transfers (Career and Sandbox)
- The clubs that come in for you are the kind that sign real players like you. A 62-rated player hears from clubs around 67, an 86 from the best in the world. Young players get a chance to step up, and older players' offers lean down.
- Offers come from where real players move: mostly your own country while you're still making your name, more and more from abroad as you get better.
- In the last year of your contract you come cheap, so more clubs look at you.
- Contracts are as long as real ones: four or five seasons for a teenager, often only one or two past 30.
- A young player who barely played last season may be offered a loan to a smaller club where they'd play.

### League table
- The league table sits next to the Living world box on wide screens, as tall as the box, and under it on smaller ones. The rest of the clubs scroll under the column names, and it opens on your club's row.
- It looks like Copero's season table, and each place is coloured by what it leads to: the title, a continental cup, promotion, the play-offs or relegation. Your place shows at the top.
- While a season plays, the table plays out with it, from the first weeks to the final standings.
- Tap the league's name to see the other divisions of your country that season, each with its trophy.
- The Living world's arrows and age menu move the table too, so you can look back at any past season.

### Living world
- Your club's season lists every competition the club plays, and always shows the Champions League, the Europa League and the Conference League, even in a year you didn't qualify.
- Going back through the years also shows the position you played that season on the game card.
- Tap an age in Copero's season table to open that season: your club, role, value and OVR, your games, goals and assists, the league table, the cups, the awards and your national team. A row that covers two or three seasons has a tab for each.
- Tap the Ballon d'Or to see its history: where you finished every year and who won.

### Pop-ups
- Fewer pop-ups. A season's news comes once, on a single card with your club and age, after the season has landed.
- Notes from the panel (saved, copied and so on) are short and close on their own. Every card has a close button and a bar that shows how long it stays.
- The "Copero99 is installed" note only shows after an install or an update.

### Sandbox
- Start from a story: Realistic, Wonderkid at a giant, Late bloomer, Iron Man, One-club legend, Journeyman or Comeback. One tap sets the growth curve, the offers, the protection and the perks for that kind of career, and you can still change anything after, even mid-career. The stories replace the old career style buttons.
- The growth curve now runs to age 45, so a career past 40 follows your plan too.
- Drag across the chart to draw your own curve, before the career or in the middle of it. The sliders are in the "Set the OVR for each age" fold under the chart.
- Offer quality is now described as your agent: from much smaller clubs up to a dream agent.

### Fixes
- The Conference League and the Golden Ball are celebrated with Copero's own trophy animation, and sit in your trophy case just like Copero's trophies, with the same label when you hover over them.
- A World Cup or continental title your country won without you is no longer celebrated as yours.
- When you won the Ballon d'Or, the Living world could still show you second. It now agrees with your trophy case.
- Awards won after 39 (Ballon d'Or, Golden Boot, Golden Glove) now show on that age's row in the season table.
- The page no longer lags. Glowing effects play once or on hover, and picking a club or staying no longer makes the page stutter.
- Windows such as the season view close with the Esc key.

## 1.1.0

### Europe and the other continents
- Continental places now work like the real thing. Each league sends its top clubs to the right cups: in England the top four go to the Champions League, fifth to the Europa League and the next one to the Conference League. Every confederation has its own places, from the Libertadores to the AFC Champions League.
- The Conference League is here, with its own trophy in your case and in the season table.
- Your first season starts from last season's real league tables, so a mid-table club can't win the Europa League out of nowhere. Clubs only play in a cup they qualified for.
- Last season's continental winners get their place, and so do domestic cup winners.

### Awards
- How you play at the World Cup or the Euros now counts toward the Ballon d'Or. A big tournament can win it for you, and a poor one can cost you.
- New: the World Cup's Golden Ball, for the best player of the tournament. It has its own trophy, and the Living world shows who won it and your numbers.
- Fixed: the Living world could show you first in the Ballon d'Or vote without the trophy in your case.

### Your career
- Your manager may ask you to change position, always to one that makes sense: a striker out wide, a winger up front, a centre-back at wing-back. You choose whether to switch. Copero's own position change card now names the new position and really moves you.
- Late in a career, the years can move you on their own: wingers drift up front, full-backs into the middle.
- New Boost style, Long Career: a normal rise, a peak that lasts about two years longer, then a slow decline.

## 1.0.1

Nothing changes in how Copero99 plays. This release tidies up the code behind it.

- The code is easier to read, and the panel's styling and the managers lists now live in their own files.
- Automatic tests now play a set of careers through the script on every change, so a fix can't quietly break something else.
- Checked against Copero's latest update: the career simulator itself didn't change, and everything still works.

## 1.0.0

The first public release.

### Three ways to play
- Every career starts with a choice, made before the first season and kept for the whole career.
- Boost rolls a hidden talent for your player: one of 11 levels from Journeyman to The Chosen One, a career style, perks, a role trait and playing traits. Copero plays the career out, and your scouting report stays sealed until you retire. You get one free reroll.
- Sandbox lets you set OVR 99 or your own growth curve, pick perks and traits by hand, get better club offers and protection from injuries and bans, retire whenever you like and go back in time.
- Vanilla is Copero exactly as it is, except that you can turn down a loan.
- Only Vanilla careers unlock achievements on your Copero account.

### The Living world
- Under the game card, your club's whole season plays out: the league table, the cup run, the continental campaign and the Club World Cup. It always matches the trophies Copero gives you.
- Your country's caps, call-ups and tournaments are shown too, and you can look back at any earlier season.
- Club and country reputations rise and fall with results, so superteams form and fade and small clubs have the odd surprise season.
- Clubs and national teams start with their real managers, taken from Wikipedia, who get sacked, hired and poached. Later in a career, some of today's star players turn up as managers.
- Promotion and relegation follow each country's real rules, play-offs included. A promotion is celebrated with a green "Promoted" arrow.
- The Club World Cup is played every 4 years, only by clubs that qualified.

### Awards
- The Ballon d'Or is voted against the season's real stars, and the jury's mood changes from year to year. Your placing shows as a medal every season, and goalkeepers can be nominated like real ones.
- League goals in stronger leagues count for more in the Golden Boot race, and goalkeepers compete for the Golden Glove.

### Your career
- From your early-to-mid 30s, a Retire card joins your decisions when your body, the bench or your drop from your best says it's time. Press it to choose how you go: retire now, play a farewell season at your club, have a last dance at the club where you started, or go home to a top club in your own country.
- There's no age limit. Playing on past your body costs OVR, games and offers, and the career only ends by itself after a big fall from your best.
- Transfer windows bring clubs that need your position, release clauses and the odd last adventure abroad. Fierce rivals won't sign each other's stars, and the same clubs seldom come back window after window.
- Your games follow your club's real season, so a starter at a big club plays 55 to 60 games.
- Club fit, form, contracts, captaincy and bans with consequences all shape a career.

### Hall of Fame
- Finished careers can be saved as FIFA-style cards, from Bronze up to Icon and National Hero, with your shirt and number, the titles and traits you earned, every club you played for and a table of every season.

### Look and feel
- Themes and fonts restyle the whole site. The default theme takes your club's colours and puts its crest and slow waves in those colours beside the game.
- Dice buttons on the name screen pick a random country, position, shirt number and foot.
- Copero's achievements window shows how far your current career is towards each achievement.
- Copero99 works on computers, tablets and phones, where the panel opens as a sheet at the bottom of the screen.
