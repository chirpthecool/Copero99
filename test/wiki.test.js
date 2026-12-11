// The Wikipedia theme: Copero's shirt in the infobox, birthdays and ages with a fixed clock, the
// infobox, the statistics tables (rowspans and totals), every edge case of the article, and the theme switch
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true, theme: 'copero' }) };
    const h = boot({ state: career({ seed: 'wiki-1', club: 'arsenal', age: 24, ovr: 75, seasons: 6 }), store });
    await h.wait(1500);
    const T = h.T;
    const doc = h.win.document;
    for (let i = 0; i < 40 && T.gameData.status !== 'ready'; i++) await h.wait(100);
    ok(T.gameData.status === 'ready', 'game data loaded');
    const teams = T.gameData.teams;
    // ---- The kit: Copero's own shirt (the Icon card's), with the player's name and number ----
    const shirt = (entity, name, number) => {
        const box = doc.createElement('div');
        box.appendChild(T.kitSvg(entity, name, number));
        return box.firstChild;
    };
    const madrid = shirt({ primary_color: teams['real-madrid'].color }, 'Ferreira', 9);
    ok(madrid.classList.contains('icard-kit') && madrid.querySelector('use').getAttribute('href') === '/career-simulator/kit-v2.svg#path2',
        'drawn from Copero’s own shirt file', madrid.outerHTML.slice(0, 160));
    ok(madrid.querySelector('use').getAttribute('fill') === '#E9E9E9', 'a white club gets Copero’s soft white', madrid.querySelector('use').getAttribute('fill'));
    ok(madrid.querySelector('textPath').textContent === 'FERREIRA' && [...madrid.querySelectorAll('text')].pop().textContent === '9', 'the name over the shoulders, the number below');
    const argentina = shirt(T.gameData.kits.ARG, 'Ferreira', 9);
    ok(argentina.querySelector('pattern') && /url\(#c99-kit-\d+\)/.test(argentina.querySelector('use').getAttribute('fill')), 'a country’s pattern from Copero’s kit data (Argentina’s stripes)');
    ok(shirt(null, 'A', 9).querySelector('[id]').id !== shirt(null, 'A', 9).querySelector('[id]').id, 'two shirts never share an id');
    const nasty = shirt({ primary_color: '"><script>x</script>' }, '<img src=x onerror=alert(1)>', '<b>');
    ok(!nasty.querySelector('script, img, b') && nasty.querySelector('textPath').textContent === '<IMG SRC=X ONERROR=ALERT(1)>' && nasty.querySelector('use').getAttribute('fill') === '#E9E9E9',
        'a bad colour falls back to white, and names stay text');

    // ---- Birthdays and ages, with a fixed clock ----
    const age = T.wikiAgeAt;
    ok(age({ y: 2000, m: 3, d: 15 }, { y: 2020, m: 3, d: 14 }) === 19 && age({ y: 2000, m: 3, d: 15 }, { y: 2020, m: 3, d: 15 }) === 20, 'a birthday counts from its day');
    ok(age({ y: 2004, m: 2, d: 29 }, { y: 2021, m: 2, d: 28 }) === 16 && age({ y: 2004, m: 2, d: 29 }, { y: 2021, m: 3, d: 1 }) === 17, '29 February: a year older on 1 March');
    ok(age({ y: 2004, m: 2, d: 29 }, { y: 2024, m: 2, d: 28 }) === 19 && age({ y: 2004, m: 2, d: 29 }, { y: 2024, m: 2, d: 29 }) === 20, '29 February in a leap year');
    ok(age({ y: 2000, m: 12, d: 31 }, { y: 2001, m: 1, d: 1 }) === 0, 'a new year is not a birthday');
    let births = 0, right = 0, leap = 0;
    for (let i = 0; i < 400; i++) {
        const firstAge = 16 + (i % 5);
        const birth = T.wikiBirth('seed-' + i, firstAge, 2026);
        births++;
        if (age(birth, { y: 2026, m: 7, d: 1 }) === firstAge) right++;
        if (birth.m === 2 && birth.d === 29) leap++;
    }
    ok(right === births, 'the birthday gives the first season’s age on 1 July', right);
    ok(leap === 0, 'a made-up birthday is never 29 February');
    ok(JSON.stringify(T.wikiBirth('same', 18, 2026)) === JSON.stringify(T.wikiBirth('same', 18, 2026)), 'the same career, the same birthday');
    ok(T.wikiBirth('x', NaN, 2026) === null && T.wikiBirth('', 18, 2026) === null, 'no age or no seed: no birthday');

    // ---- A full career: 3 seasons at Arsenal, Chelsea with a 2-season loan to Leeds, back to Arsenal ----
    const name = (id) => teams[id].name;
    const entryOf = (o) => {
        const seasons = o.seasons.map(([teamId, extra], i) => Object.assign({ age: 18 + i, teamId: teamId, tier: 1, up: false, club: name(teamId), ovr: 70,
            apps: 30 + i, goals: 10 + i, assists: 3, trophies: [], awards: [], won: [] }, extra || {}));
        const national = o.national || [];
        return { seed: o.seed || 'wiki-entry', name: o.name || 'Silva', country: o.country === undefined ? 'Brazil' : o.country, code: o.code || 'BRA', confed: 'CONMEBOL',
            position: o.position || 'ST', number: 9, retiredAt: o.retiredAt || 18 + seasons.length, peak: 85, apps: 0, goals: 0, assists: 0, trophyCount: 0, awardCount: 0,
            trophies: {}, awards: {}, stints: o.stints || [], seasonList: o.noSeasons ? undefined : seasons,
            ntApps: national.reduce((s, p) => s + p.apps, 0), ntGoals: national.reduce((s, p) => s + p.goals, 0), national: national,
            ended: o.ended || 'voluntary', year0: 2026, kind: 'copero', boost: null };
    };
    const full = entryOf({ seasons: [['arsenal'], ['arsenal', { trophies: ['league'], won: ['Premier League'] }], ['arsenal'], ['chelsea'],
        ['leeds', { loanFrom: 'chelsea' }], ['leeds', { loanFrom: 'chelsea', trophies: ['world_cup'], won: ['World Cup'] }], ['chelsea'], ['arsenal'],
        ['arsenal', { awards: ['ballon_dor'], won: ["Ballon d'Or"] }]],
        national: [{ from: 20, to: 21, apps: 8, goals: 3 }, { from: 24, to: 26, apps: 15, goals: 6 }], retiredAt: 27 });
    const m = T.wikiArticle(full);
    const spells = T.wikiSpells(m.seasons);
    ok(spells.length === 3 && spells[1].loans.length === 1 && spells[2].returning, 'spells: Arsenal, Chelsea with a loan, back to Arsenal', spells.map(s => [s.teamId, s.loans.length, s.returning]));
    const senior = m.infobox.senior.map(r => [r.years, r.club, r.loan, r.apps, r.goals]);
    ok(JSON.stringify(senior) === JSON.stringify([['2026–2029', name('arsenal'), false, 93, 33], ['2029–2033', name('chelsea'), false, 69, 29],
        ['2030–2032', name('leeds'), true, 69, 29], ['2033–2035', name('arsenal'), false, 75, 35]]), 'infobox: spells, the loan inside its club’s, numbers per spell', senior);
    ok(m.infobox.total.apps === 306 && m.infobox.total.goals === 126, 'infobox: the senior total', m.infobox.total);
    ok(m.infobox.national.length === 1 && m.infobox.national[0].years === '2028–2035' && m.infobox.national[0].apps === 23 && m.infobox.national[0].goals === 9,
        'infobox: the national team row', m.infobox.national);
    ok(m.infobox.asOf === '30 June 2035', '“correct as of” the end of the last season', m.infobox.asOf);
    const dob = m.infobox.personal.find(p => p[0] === 'Date of birth');
    ok(dob && dob[1][0].indexOf('(age ' + age(m.birth, { y: 2035, m: 6, d: 30 }) + ')') > 0, 'the age on the article’s date', dob && dob[1][0]);
    const fixed = T.wikiArticle(full, { now: { y: 2050, m: 1, d: 1 } });
    ok(fixed.infobox.personal[0][1][0].indexOf('(age ' + age(fixed.birth, { y: 2050, m: 1, d: 1 }) + ')') > 0, 'an injected clock sets the age', fixed.infobox.personal[0][1][0]);
    ok(m.infobox.medals && m.infobox.medals.items[0].years[0] === '2032', 'medal record: the World Cup in the summer the season ended', m.infobox.medals);
    const blocks = T.wikiClubBlocks(m.seasons);
    ok(JSON.stringify(blocks.map(bl => [bl.teamId, bl.loan, bl.seasons.length])) === JSON.stringify([['arsenal', false, 3], ['chelsea', false, 1], ['leeds', true, 2], ['chelsea', false, 1], ['arsenal', false, 2]]),
        'table blocks: one a club, the loan its own', blocks.map(bl => [bl.teamId, bl.loan, bl.seasons.length]));
    ok(JSON.stringify(m.sections.map(s => s.number + ' ' + s.title)) === JSON.stringify(['1 Early life', '2 Club career', '2.1 ' + name('arsenal'), '2.2 ' + name('chelsea'),
        '2.2.1 Loan to ' + name('leeds'), '2.3 Return to ' + name('arsenal'), '3 International career', '4 Style of play', '5 Legacy', '6 Career statistics', '6.1 Club',
        '6.2 International', '7 Honours', '8 References', '9 External links']), 'sections and their numbers', m.sections.map(s => s.number + ' ' + s.title));
    ok(m.honours.map(g => g.title).join('|') === [name('arsenal'), 'Brazil', 'Individual'].join('|') && m.honours[2].items[0].years[0] === '2035', 'honours: club, country, individual (the Ballon d’Or by year)', m.honours);
    ok(/Brazilian former professional footballer who played as a striker/.test(m.lead[0].join('|')), 'lead: nationality, former, position', m.lead[0]);

    // Drawn
    const art = T.buildWikiArticle(full, {});
    doc.body.appendChild(art);
    const text = art.textContent;
    ok(art.querySelector('h1').textContent === 'Silva' && /From Wikipedia, the free encyclopedia/.test(text), 'title and site line');
    const cells = (tr) => [...tr.cells].map(c => c.textContent.trim()).join(' ');
    const rows = [...art.querySelectorAll('.c99w-infobox tr')].filter(tr => tr.querySelector('.c99w-normal')).map(cells);
    ok(rows[2] === '2030–2032 → ' + name('leeds') + ' (loan) 69 (29)', 'infobox: the loan row', rows);
    ok(/\* Club appearances and goals in all competitions, correct as of 30 June 2035/.test(text) && /‡ National team caps and goals, correct as of 30 June 2035/.test(text), 'infobox footnotes');
    const kitBox = art.querySelector('.c99w-infobox .c99w-kitbox');
    ok(kitBox && kitBox.getAttribute('role') === 'img' && kitBox.querySelector('svg.icard-kit[aria-hidden="true"]') && /home kit/.test(art.querySelector('.c99w-ib-caption').textContent),
        'Copero’s shirt and its caption');
    ok(kitBox.getAttribute('aria-label') === 'Kit: the back of a ' + name('arsenal') + ' home shirt, with ' + full.name + ' across the shoulders and the number ' + m.infobox.kit.number,
        'the kit is described for screen readers', kitBox.getAttribute('aria-label'));
    ok(kitBox.querySelector('textPath').textContent === full.name.toUpperCase() && m.infobox.kit.entity.primary_color === teams.arsenal.color, 'the shirt: the main club’s colour and the player’s name');
    ok(art.querySelector('.c99w-ib-caption').textContent === "Silva's number 9 in the " + name('arsenal') + ' home kit', 'caption: the name, the number and the main club’s home kit',
        art.querySelector('.c99w-ib-caption').textContent);
    ok(T.wikiArticle(Object.assign({}, full, { number: null })).infobox.kit.caption === "Silva's " + name('arsenal') + ' home kit', 'caption: no number recorded, none claimed');
    const countryOnly = T.wikiArticle(entryOf({ seasons: [] }));
    ok(countryOnly.infobox.kit && countryOnly.infobox.kit.caption === "Silva's number 9 in the Brazil home kit" && countryOnly.infobox.kit.entity === T.gameData.kits.BRA,
        'no club: the country’s kit and name', countryOnly.infobox.kit && countryOnly.infobox.kit.caption);
    const club = art.querySelectorAll('.c99w-wikitable')[0];
    const spans = [...club.querySelectorAll('tbody th[rowspan]')].map(th => th.rowSpan);
    ok(JSON.stringify(spans) === JSON.stringify([4, 1, 3, 1, 3]), 'club table: each club cell spans its seasons and Total', spans);
    const totals = [...club.querySelectorAll('tr.c99w-total')].map(cells);
    ok(JSON.stringify(totals) === JSON.stringify(['Total 93 33', 'Total 69 29', 'Total 75 35', 'Career total 306 126']), 'club table: totals per club and for the career', totals);
    ok(/\(loan\)/.test(club.querySelectorAll('tbody th[rowspan]')[2].textContent), 'club table: the loan block says so');
    const nat = art.querySelectorAll('.c99w-wikitable')[1];
    ok(nat && nat.querySelector('th[rowspan]').rowSpan === 3 && cells(nat.querySelector('tr.c99w-total')) === 'Total 23 9', 'international table: periods and total');
    // References: every citation leads to its source, every source back to each citation
    const sups = [...art.querySelectorAll('sup.c99w-ref')];
    ok(sups.length === 10 && sups.every(s => art.querySelector('[id="' + s.querySelector('a').getAttribute('href').slice(1) + '"]')), 'citations link to the list', sups.length);
    const items = [...art.querySelectorAll('.c99w-references > li')];
    ok(items.length === 5 && items.every(li => li.querySelector('.c99w-placeholder') && /^Placeholder reference/.test(li.querySelector('.c99w-reftext').textContent)), 'five placeholder references, marked', items.length);
    ok(items.some(li => /early life is made up/.test(li.textContent)), 'the made-up early life says so in its reference');
    const backs = items.flatMap(li => [...li.querySelectorAll('.c99w-backlink a')]);
    ok(backs.length === sups.length && backs.every(x => art.querySelector('[id="' + x.getAttribute('href').slice(1) + '"]').tagName === 'SUP'), 'backlinks lead to each citation', backs.length);
    const honoursRef = items.find(li => /trophy case/.test(li.textContent));
    ok(honoursRef.querySelectorAll('.c99w-backlink sup').length === 3 && /^\^ a b c/.test(honoursRef.querySelector('.c99w-backlink').textContent.trim()), 'a source cited three times: ^ a b c',
        honoursRef.querySelector('.c99w-backlink').textContent);
    // Contents: the same numbers as the headings, each link to a heading of this article
    const toc = [...art.querySelectorAll('.c99w-toc a')];
    ok(toc.length === m.sections.length + 1 && toc.slice(1).every((x, i) => x.querySelector('.c99w-tocnum').textContent === m.sections[i].number), 'contents: (Top) and every section, numbered');
    const targets = toc.map(x => art.querySelector('[id="' + x.getAttribute('href').slice(1) + '"]'));
    ok(targets.every(Boolean) && targets.slice(1).every((t, i) => t.textContent === m.sections[i].title), 'contents: links reach their headings');
    const ids = [...art.querySelectorAll('[id]')].map(n => n.id);
    ok(new Set(ids).size === ids.length, 'no id twice in an article');
    const second = T.buildWikiArticle(full, {});
    ok([...second.querySelectorAll('[id]')].every(n => ids.indexOf(n.id) < 0), 'two articles never share an id');
    const before = h.win.location.href;
    toc[3].dispatchEvent(new h.win.MouseEvent('click', { bubbles: true, cancelable: true }));
    ok(h.win.location.href === before && doc.activeElement === targets[3], 'a contents link moves to its heading and leaves the address alone', doc.activeElement && doc.activeElement.textContent);
    const toggle = art.querySelector('.c99w-toggle');
    const medals = art.querySelector('#' + toggle.getAttribute('aria-controls'));
    ok(medals.hidden && toggle.textContent === 'show', 'medal record starts folded');
    toggle.click();
    ok(!medals.hidden && toggle.textContent === 'hide' && toggle.getAttribute('aria-expanded') === 'true' && /FIFA World Cup|World Cup/.test(medals.textContent), 'medal record opens');
    ok(art.querySelectorAll('.c99w-catlinks li').length >= 6 && /births/.test(art.querySelector('.c99w-catlinks').textContent), 'categories at the foot');
    art.remove();

    // ---- Edge cases ----
    const draw = (entry, opts) => {
        const model = T.wikiArticle(entry, opts);
        const node = T.buildWikiArticle(entry, opts);
        return { model, node, text: node.textContent, titles: model.sections.map(s => s.title), numbers: model.sections.filter(s => s.level === 2).map(s => s.number) };
    };
    const consecutive = (numbers) => numbers.every((n, i) => n === String(i + 1));
    // One club, a goalkeeper, no caps, no honours
    const keeper = draw(entryOf({ seasons: [['arsenal', { cs: 12 }], ['arsenal', { cs: 14 }], ['arsenal', { cs: 9 }]], position: 'GK', country: 'Brazil' }));
    ok(/spent his entire senior career at/.test(keeper.text) && keeper.model.infobox.senior.length === 1 && !keeper.model.infobox.total, 'one club: one spell, no infobox total');
    ok(keeper.model.infobox.personal.some(p => p[0] === 'Position' && p[1][0] === 'Goalkeeper') && /kept 35 clean sheets/.test(keeper.text) &&
        keeper.model.categories.indexOf("Men's association football goalkeepers") >= 0, 'a goalkeeper: position, clean sheets, category');
    ok(keeper.titles.indexOf('International career') < 0 && keeper.titles.indexOf('Honours') < 0 && keeper.titles.indexOf('International') < 0 && !/‡/.test(keeper.text),
        'no caps, no honours: those sections are left out', keeper.titles);
    ok(consecutive(keeper.numbers), 'numbers stay in order with sections left out', keeper.numbers);
    ok(keeper.node.querySelectorAll('.c99w-references li').length === 3, 'only the sources the article cites (birth, early life, club)');
    // An outfield player
    ok(/averaged \d\.\d\d goals and \d\.\d\d assists per game|he scored \d+ goals and set up \d+/.test(m.sections.find(s => s.title === 'Style of play').blocks[0].p.join('')), 'an outfield player: goals and assists');
    // Many clubs
    const many = draw(entryOf({ seasons: ['arsenal', 'chelsea', 'liverpool', 'everton', 'fulham', 'leeds'].map(id => [id]) }));
    ok(/He also played for .+, .+, .+ and two other clubs/.test(many.text) && many.model.infobox.senior.length === 6 && many.model.infobox.total.apps === 30 + 31 + 32 + 33 + 34 + 35, 'many clubs', many.model.lead[1]);
    ok(many.node.querySelectorAll('.c99w-wikitable tr.c99w-total').length === 1, 'one-season clubs get no Total row');
    // Unknown birth date
    const unknown = draw(entryOf({ seasons: [['arsenal', { age: null }], ['arsenal', { age: null }]] }));
    ok(!unknown.model.birth && !/\(born/.test(unknown.text) && !unknown.model.infobox.personal.some(p => p[0] === 'Date of birth') &&
        !unknown.model.categories.some(c => /births/.test(c)), 'unknown birth date: no birthday anywhere');
    // Still playing vs retired
    const active = draw(full, { active: true });
    ok(/ plays as a striker for /.test(active.text) && active.model.infobox.senior[3].years === '2033–' && active.model.infobox.personal.some(p => p[0] === 'Current team'),
        'still playing: plays, open years, current team', active.model.infobox.senior[3]);
    ok(/former professional/.test(text) && !/former/.test(active.model.lead[0].join('')) && /chose to retire at the end of the 2034–35 season, aged 27/.test(text), 'retired: former, and how it ended');
    // A long name with accents and markup-looking letters
    const odd = 'Ñúñez-Øyvind Wolfeschlegelsteinhausenbergerdorff <b>"&\'';
    const long = draw(entryOf({ seasons: [['arsenal']], name: odd, seed: 'odd' }));
    ok(long.node.querySelector('h1').textContent === odd && !long.node.querySelector('h1 b') && long.node.querySelector('caption').textContent === odd, 'a long, odd name is text, never markup');
    ok([...long.node.querySelectorAll('[id]')].every(n => /^(c99w\d+|c99-kit-\d+)-?[^\s"'<>]*$/.test(n.id)), 'ids stay plain', [...long.node.querySelectorAll('[id]')].map(n => n.id));
    // Nationality without a word for its people
    const nowhere = draw(entryOf({ seasons: [['arsenal']], country: 'Atlantis' }));
    ok(/is a former professional footballer from Atlantis/.test(nowhere.text) && nowhere.model.categories.indexOf("Men's footballers from Atlantis") >= 0, 'a country without a demonym');
    // The oldest saves: club spells only, numbers unknown
    const old = draw(entryOf({ seasons: [], noSeasons: true, stints: [{ teamId: 'arsenal', club: name('arsenal'), from: 18, to: 20, seasons: 3, won: { 'Premier League': 2 } }] }));
    ok(old.model.seasons.length === 3 && old.node.querySelectorAll('.c99w-wikitable td').length && [...old.node.querySelectorAll('.c99w-wikitable td')].some(td => td.textContent === '—'),
        'old saves: missing numbers are —');
    ok(/Premier League: ×2/.test(old.text), 'old saves: honours as counts');
    // Two careers with one name: a hatnote, its link opening the other
    let opened = null;
    const twin = entryOf({ seasons: [['chelsea']], seed: 'twin', country: 'Argentina' });
    const withTwin = draw(full, { others: [full, twin], openEntry: (e) => { opened = e; } });
    const hat = withTwin.node.querySelector('.c99w-hatnote');
    ok(hat && /For the Argentine footballer born \d{4}, see Silva \(footballer, born \d{4}\)\./.test(hat.textContent), 'hatnote for a second Silva', hat && hat.textContent);
    hat.querySelector('a').click();
    ok(opened === twin, 'the hatnote opens the other career');
    ok(!draw(full, { others: [full] }).node.querySelector('.c99w-hatnote'), 'no hatnote for one of a kind');

    // ---- The new save fields (buildHofEntry) ----
    const st = career({ seed: 'wiki-save', club: 'chelsea', age: 25, ovr: 75, seasons: 6, position: 'GK' });
    st.seasons.forEach((s, i) => { s.teamId = i === 2 || i === 3 ? 'leeds' : 'chelsea'; s.stats.cleanSheets = 12; });
    st.log = [{ age: st.seasons[0].age, type: 'transfer', payload: { teamId: 'chelsea', contractTeamId: 'chelsea' } },
        { age: st.seasons[2].age, type: 'join_loan', payload: { teamId: 'leeds', contractTeamId: 'chelsea' } },
        { age: st.seasons[4].age, type: 'stay', payload: { teamId: 'chelsea', contractTeamId: 'chelsea' } },
        { age: 25, type: 'retired', payload: { age: 25, reason: 'no_offers' } }];
    st.nationalTeamPeriods = [{ ageStart: st.seasons[1].age, ageEnd: st.seasons[2].age, stats: { appearances: 5, goals: 1 } }];
    const saved = T.buildHofEntry(st);
    ok(saved.seasonList.map(s => s.loanFrom || '').join(',') === ',,chelsea,chelsea,,', 'saved: the loans', saved.seasonList.map(s => s.loanFrom));
    ok(saved.seasonList.every(s => s.cs === 12), 'saved: a keeper’s clean sheets');
    ok(saved.national.length === 1 && saved.national[0].apps === 5 && saved.ntApps === 5 && saved.ended === 'no_offers' && saved.year0 === 2026, 'saved: call-ups, the end, the first year', saved.national);
    const savedArt = T.wikiArticle(saved);
    ok(savedArt.infobox.senior.some(r => r.loan && r.club === name('leeds')) && /No club offered him a new contract|Without a new contract/.test(JSON.stringify(savedArt.sections)), 'a saved career reads right');

    // ---- The theme: in the picker, saved, the whole page in Wikipedia's look, the article in place of the Icon card ----
    ok(T.THEMES.wikipedia && T.THEMES.wikipedia.name === 'Wikipedia', 'Wikipedia is a theme');
    T.showLook();
    const pick = (key) => doc.querySelector('#copero99-modal .look-pick[data-theme="' + key + '"]');
    ok(pick('wikipedia') && /Wikipedia/.test(pick('wikipedia').textContent), 'the picker shows it');
    pick('midnight').click();
    ok(doc.documentElement.getAttribute('data-c99-theme') === 'midnight', 'another theme tints the page');
    pick('wikipedia').click();
    ok(T.ui().theme === 'wikipedia' && JSON.parse(h.store.copero99_ui).theme === 'wikipedia', 'picked and saved');
    const themeCss = () => doc.getElementById('copero99-theme-css').textContent;
    ok(doc.documentElement.getAttribute('data-c99-theme') === 'wikipedia' && /html\[data-c99-theme=wikipedia\]:not\(\.dark\) \{[^}]*--background: 0 0% 100%/.test(themeCss()) &&
        /--wl-link: #36c/.test(themeCss()) && /--radius: 2px/.test(themeCss()), 'Wikipedia dresses the whole page: its colours, links and corners');
    ok(!/html\[data-c99-theme\]:not\(\.dark\)\{--background:222/.test(themeCss()), 'nothing of the theme before it is left');
    const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'wiki-theme.css'), 'utf8');
    ok(!/[\\`]|\$\{/.test(raw) && T.THEMES.wikipedia.css.replace(/\r/g, '').trim() === raw.replace(/\r/g, '').trim(), 'its stylesheet fits in the script unchanged');
    pick('ocean').click();
    ok(doc.documentElement.getAttribute('data-c99-theme') === 'ocean' && pick('ocean').classList.contains('active') && !pick('wikipedia').classList.contains('active'), 'switching away works');
    ok(!/wikipedia|--wl-/.test(themeCss()) && !doc.documentElement.matches('[data-c99-theme=wikipedia]'), 'switching away takes all of its look away');
    pick('copero').click();
    ok(!doc.documentElement.hasAttribute('data-c99-theme') && themeCss() === '', 'Copero’s own look: no attribute, no styles');
    pick('wikipedia').click();
    const state = h.page.state;
    T.askHofSave(state);
    let modal = doc.getElementById('copero99-modal');
    ok(modal.querySelector('.c99-wiki') && !modal.querySelector('.icard') && [...modal.querySelectorAll('button')].some(x => x.textContent === 'Save career'), 'the save window shows the article');
    [...modal.querySelectorAll('button')].find(x => x.textContent === 'Save career').click();
    ok(T.hof().length === 1, 'saved to the Hall of Fame');
    T.showHofCareer(T.hof()[0]);
    modal = doc.getElementById('copero99-modal');
    ok(modal.querySelector('.c99-wiki') && [...modal.querySelectorAll('button')].some(x => x.textContent === 'Delete career'), 'the Hall of Fame shows the article');
    T.showLook();
    pick('copero').click();
    T.showHofCareer(T.hof()[0]);
    modal = doc.getElementById('copero99-modal');
    ok(modal.querySelector('.icard') && !modal.querySelector('.c99-wiki'), 'other themes keep the Icon card');
    ok(/@container/.test([...doc.querySelectorAll('style')].map(s => s.textContent).join('')) && /\.c99-wiki/.test([...doc.querySelectorAll('style')].map(s => s.textContent).join('')), 'its styles are on the page');

    // Saved across a reload
    const again = boot({ state: career({ seed: 'wiki-2', club: 'arsenal', age: 20, seasons: 2 }), store: { copero99_ui: JSON.stringify({ themePicked: true, theme: 'wikipedia' }) } });
    await again.wait(600);
    ok(again.T.ui().theme === 'wikipedia', 'the theme is kept after a reload');
    done();
})();
