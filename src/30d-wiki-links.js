    // ========================================================================
    // Wikipedia theme: links (the entities an article names, the linking pass, and the pages a link opens)
    // ========================================================================

    // Entity keys: player:<seed>, club:<id>, comp:<name>@<country> (a domestic title; continental and national-team
    // ones have no @), award:<name>, country:<code>, nation:<country name>, cat:<category>. Pages nobody can open yet
    // (red links): place:<city, country>, person:<name>, and any unknown name
    const wikiFold = (text) => String(text).replace(/[’‘]/g, "'");
    /**
     * The entities an article links to. add(key, title, names): names are matched in plain text (longest first, whole
     * words, ’ = '); a name two entities share goes to the one added first, so add the article's own context first.
     * Clubs, people and places are only linked where the prose names them on purpose ({a, to}): a city called like a
     * club must not turn into the club.
     */
    function wikiRegistry() {
        const titles = new Map();
        const byName = new Map();
        let matcher = null;
        return {
            titles: titles,
            add(key, title, names) {
                if (!titles.has(key)) titles.set(key, String(title));
                for (const name of names || []) {
                    const folded = wikiFold(name).trim();
                    if (folded && !byName.has(folded)) {
                        byName.set(folded, key);
                        matcher = null;
                    }
                }
                return key;
            },
            keyFor: (name) => byName.get(wikiFold(name)) || null,
            // One pattern for every name, longest first so "Brazil national team" wins over "Brazil"; letters or digits
            // right before or after a match mean it is part of a longer word
            matcher() {
                if (!matcher && byName.size) {
                    const names = [...byName.keys()].sort((a, b) => b.length - a.length)
                        .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]"));
                    matcher = new RegExp('(?<![\\p{L}\\p{N}])(?:' + names.join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
                }
                return matcher;
            }
        };
    }
    /**
     * The linking pass over one paragraph's runs: explicit links ({a, to}, or {a} looked up by name) and names found in
     * plain text become links the first time `seen` meets their entity, plain text after that (Wikipedia links a thing
     * once in the lead and once in the body). Unknown {a} names keep a "missing:" key, a red link.
     */
    function wikiLinkRuns(runs, registry, seen) {
        const out = [];
        const link = (text, key) => {
            if (seen.has(key)) out.push(text);
            else {
                seen.add(key);
                out.push({ a: text, to: key });
            }
        };
        for (const part of runs) {
            if (!part) continue;
            if (typeof part === 'string') {
                const re = registry.matcher();
                if (!re) {
                    out.push(part);
                    continue;
                }
                re.lastIndex = 0;
                let at = 0, m;
                while ((m = re.exec(part))) {
                    if (m.index > at) out.push(part.slice(at, m.index));
                    link(m[0], registry.keyFor(m[0]));
                    at = m.index + m[0].length;
                }
                if (at < part.length) out.push(part.slice(at));
            } else if ('a' in part) {
                link(part.a, part.to || registry.keyFor(part.a) || 'missing:' + part.a);
            } else out.push(part);
        }
        return out;
    }
    // A domestic title's key carries its country (two countries can both have a "Primera División")
    function wikiCompKey(name, teamId, key) {
        const domestic = key && NATIONAL_TROPHIES.indexOf(key) < 0 && !/^continental|club_world/.test(key);
        const country = domestic && gameData.teams[teamId] ? gameData.teams[teamId].country : '';
        return 'comp:' + name + (country ? '@' + country : '');
    }
    // The entities of one article (its facts from wikiArticle), the article's own first
    function wikiArticleRegistry(facts) {
        const reg = wikiRegistry();
        for (const s of facts.seasons) {
            for (const t of s.trophies) reg.add(wikiCompKey(t.name, s.teamId, t.key), t.name, [t.name]);
            const league = s.tier !== null && s.teamId && gameData.teams[s.teamId] ? trophyName('league', s.teamId, s.tier) : '';
            if (league) reg.add(wikiCompKey(league, s.teamId, 'league'), league, [league]);
            for (const r of s.runs || []) reg.add(wikiCompKey(r[1], s.teamId, r[0]), r[1], [r[1]]);
            for (const a of s.awards) reg.add('award:' + a.name, a.name, [a.name]);
        }
        reg.add('award:' + TROPHY_NAMES.ballon_dor, TROPHY_NAMES.ballon_dor, [TROPHY_NAMES.ballon_dor]);
        if (facts.country) {
            reg.add('nation:' + facts.country, facts.country + ' national football team', [facts.country + ' national team', facts.country + ' national football team']);
            if (facts.code) reg.add('country:' + facts.code, facts.country, [facts.country]);
        }
        for (const code of new Set(facts.seasons.map(s => (gameData.teams[s.teamId] || {}).country).filter(Boolean))) {
            const name = (gameData.countries[code] || {}).name;
            if (name) reg.add('country:' + code, name, [name]);
        }
        return reg;
    }

    // ---- Pages: what a link opens. ctx = { entries (the Hall of Fame plus the career on screen), current }
    const wikiEntries = (ctx) => {
        const seen = new Set();
        return (ctx.entries || []).filter(e => e && !seen.has(String(e.seed)) && seen.add(String(e.seed)));
    };
    // Whether a link's page exists (a red link when not)
    function wikiHasPage(key, ctx) {
        const [kind, rest] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
        if (kind === 'player') return wikiEntries(ctx).some(e => String(e.seed) === rest);
        if (kind === 'club') return !!gameData.teams[rest] || wikiEntries(ctx).some(e => wikiSeasons(e).some(s => s.teamId === rest));
        if (kind === 'country') return !!gameData.countries[rest];
        return kind === 'comp' || kind === 'award' || kind === 'nation' || kind === 'cat';
    }
    // Every season of every career in ctx, with its career: [{e, s, year0}]
    function wikiAllSeasons(ctx) {
        return wikiEntries(ctx).flatMap(e => {
            const year0 = Number(e.year0) > 0 ? Number(e.year0) : CAREER_START_YEAR;
            return wikiSeasons(e).map(s => ({ e: e, s: s, year0: year0 }));
        });
    }
    const wikiPlayerLink = (e) => ({ a: String(e.name || 'Unknown'), to: 'player:' + e.seed });
    // One line a career: "Silva (Brazil) – 2027–28, 2029–30"
    function wikiWinnerLines(rows) {
        const by = new Map();
        for (const row of rows) {
            if (!by.has(row.e.seed)) by.set(row.e.seed, { e: row.e, years: [], clubs: [] });
            const line = by.get(row.e.seed);
            line.years.push(row.year);
            if (row.club && !line.clubs.some(c => c.to === row.club.to)) line.clubs.push(row.club);
        }
        return [...by.values()].map(line => [wikiPlayerLink(line.e)].concat(line.clubs.length ? [' ('] : [],
            line.clubs.flatMap((club, k) => (k ? [', ', club] : [club])), line.clubs.length ? [')'] : [], [' – ' + line.years.join(', ')]));
    }
    /**
     * The page a link opens, as a page model {title, lead, sections, categories}, or null when there is none (a red
     * link). A player's page is his article (wikiArticle). Pages say only what the game data and the saved careers hold.
     */
    function wikiPage(key, ctx) {
        const kind = key.slice(0, key.indexOf(':')), rest = key.slice(key.indexOf(':') + 1);
        // (sections numbered and anchored as wikiArticle does, all at the top level)
        const page = (title, lead, sections) => ({ title: title, lead: lead, categories: [],
            sections: (sections || []).map((s, k) => Object.assign(s, { anchor: s.title.replace(/\s+/g, '_'), number: String(k + 1) })) });
        const list = (title, items, empty) => ({ level: 2, title: title, blocks: items.length ? [{ list: items }] : [{ p: [empty] }] });
        const all = wikiAllSeasons(ctx);
        if (kind === 'player') {
            const entry = wikiEntries(ctx).find(e => String(e.seed) === rest);
            return entry ? wikiArticle(entry, { others: ctx.entries }) : null;
        }
        if (kind === 'club') {
            const team = gameData.teams[rest];
            const rows = all.filter(r => r.s.teamId === rest);
            if (!team && !rows.length) return null;
            const name = team ? team.name : rows[0].s.club;
            const country = team && (gameData.countries[team.country] || {}).name;
            const league = team ? trophyName('league', rest, team.tier) : '';
            const the = wikiThe(league) === league ? '' : 'the ';
            const lead = [[{ b: name }, ' is a professional football club' + (country ? ' from ' : '')].concat(country ? [{ a: country, to: 'country:' + team.country }] : [],
                league ? [team.tier > 1 ? '. It plays in the ' + wikiOrdinal(team.tier) + ' tier, ' + the : '. It plays in ' + the, { a: league, to: wikiCompKey(league, rest, 'league') }] : [], ['.'])];
            const players = new Map();
            for (const r of rows) {
                if (!players.has(r.e.seed)) players.set(r.e.seed, { e: r.e, first: r.s.i, last: r.s.i, apps: 0, goals: 0, known: true, year0: r.year0 });
                const p = players.get(r.e.seed);
                p.last = r.s.i;
                if (r.s.apps === null) p.known = false;
                else { p.apps += r.s.apps; p.goals += r.s.goals || 0; }
            }
            const honours = rows.flatMap(r => r.s.trophies.filter(t => NATIONAL_TROPHIES.indexOf(t.key) < 0).map(t => ({ e: r.e, name: t.name, key: t.key, year: wikiSeason(r.year0 + r.s.i) })));
            const titles = [...new Set(honours.map(h => h.name))];
            return page(name, lead, [
                list('Hall of Fame players', [...players.values()].map(p => [wikiPlayerLink(p.e), ' (' + wikiYears(p.year0, p.first, p.last) + ')' +
                    (p.known ? ': ' + wikiCount(p.apps, 'appearance') + ', ' + wikiCount(p.goals, 'goal') : '')]), 'No Hall of Fame career has played for the club.'),
                list('Honours with Hall of Fame players', titles.map(title => {
                    const h = honours.filter(x => x.name === title);
                    return [{ a: title, to: wikiCompKey(title, rest, h[0].key) }, ': ' + [...new Set(h.map(x => x.year))].join(', ')];
                }), 'None yet.')
            ]);
        }
        if (kind === 'comp' || kind === 'award') {
            const [name, scope] = rest.split('@');
            const award = kind === 'award';
            const rows = all.flatMap(r => (award ? r.s.awards : r.s.trophies)
                .filter(t => t.name === name && (award || wikiCompKey(t.name, r.s.teamId, t.key) === key))
                .map(t => ({ e: r.e, t: t, year: NATIONAL_TROPHIES.indexOf(t.key) >= 0 || WIKI_YEAR_AWARDS.indexOf(t.key) >= 0 ? String(r.year0 + r.s.i + 1) : wikiSeason(r.year0 + r.s.i),
                    club: NATIONAL_TROPHIES.indexOf(t.key) >= 0 ? { a: r.e.country, to: 'nation:' + r.e.country } : { a: r.s.club, to: 'club:' + r.s.teamId } })));
            const sample = rows[0] && rows[0].t.key;
            const leagueTier = scope ? Object.keys(gameData.leagues).find(k => k.startsWith(scope + ':') && gameData.leagues[k] === name) : null;
            const where = scope && (gameData.countries[scope] || {}).name;
            const whereRuns = where ? [{ a: where, to: 'country:' + scope }] : [];
            let lead;
            if (award) lead = [{ b: name }, ' is an individual award in association football.'];
            else if (leagueTier || sample === 'league') {
                const tier = leagueTier ? Number(leagueTier.split(':')[1]) : 1;
                lead = [{ b: name }, ' is the ' + (tier > 1 ? wikiOrdinal(tier) + ' tier' : 'top division') + ' of men’s football' + (where ? ' in ' : '')].concat(whereRuns, ['.']);
            } else if (sample === 'world_cup' || sample === 'national_continental') lead = [{ b: name }, ' is an international tournament for men’s national teams.'];
            else if (/^continental|club_world/.test(sample || '')) lead = [{ b: name }, ' is an international competition for men’s football clubs.'];
            else lead = [{ b: name }, ' is a men’s football competition' + (where ? ' in ' : '')].concat(whereRuns, ['.']);
            return page(name, [lead], [list('Hall of Fame winners', wikiWinnerLines(rows), 'No Hall of Fame career has won it yet.')]);
        }
        if (kind === 'country') {
            const info = gameData.countries[rest];
            if (!info) return null;
            const name = info.name;
            const leagues = Object.keys(gameData.leagues).filter(k => k.startsWith(rest + ':')).sort().map(k => gameData.leagues[k]);
            const lead = [['Men’s football in ', { b: name }, ' is played' + (leagues.length ? ' across a league system of ' + wikiWords(leagues.length, 'division') + ', headed by ' : ' at club and national level.')]
                .concat(leagues.length ? [{ a: leagues[0], to: 'comp:' + leagues[0] + '@' + rest }, '. The country’s team is the ', { a: name + ' national football team', to: 'nation:' + name }, '.'] : [])];
            const people = wikiEntries(ctx).filter(e => e.code === rest || e.country === name);
            const clubs = [...new Set(all.filter(r => (gameData.teams[r.s.teamId] || {}).country === rest).map(r => r.s.teamId))];
            return page('Football in ' + name, lead, [
                list('Leagues', leagues.map(l => [{ a: l, to: 'comp:' + l + '@' + rest }]), 'None in the game.'),
                list('Hall of Fame players from ' + name, people.map(e => [wikiPlayerLink(e)]), 'None yet.'),
                list('Clubs Hall of Fame careers played for', clubs.map(id => [{ a: (gameData.teams[id] || {}).name || clubName(id), to: 'club:' + id }]), 'None yet.')
            ]);
        }
        if (kind === 'nation') {
            const people = wikiEntries(ctx).filter(e => e.country === rest && (Number(e.ntApps) || 0) > 0);
            const code = (Object.keys(gameData.countries).find(k => gameData.countries[k].name === rest)) || '';
            const lead = [['The ', { b: rest + ' national football team' }, ' represents '].concat(code ? [{ a: rest, to: 'country:' + code }] : [rest], [' in men’s international football.'])];
            const titles = all.filter(r => r.e.country === rest).flatMap(r => r.s.trophies.filter(t => NATIONAL_TROPHIES.indexOf(t.key) >= 0)
                .map(t => ({ e: r.e, t: t, year: String(r.year0 + r.s.i + 1) })));
            const names = [...new Set(titles.map(x => x.t.name))];
            return page(rest + ' national football team', lead, [
                list('Hall of Fame internationals', people.map(e => [wikiPlayerLink(e), ': ' + wikiCount(Number(e.ntApps) || 0, 'cap') + ', ' + wikiCount(Number(e.ntGoals) || 0, 'goal')]), 'None yet.'),
                list('Honours with Hall of Fame players', names.map(n => [{ a: n, to: 'comp:' + n }, ': ' + [...new Set(titles.filter(x => x.t.name === n).map(x => x.year))].join(', ')]), 'None yet.')
            ]);
        }
        if (kind === 'cat') {
            const members = wikiEntries(ctx).filter(e => wikiArticle(e, {}).categories.indexOf(rest) >= 0);
            return page('Category:' + rest, [['The following ' + wikiWords(members.length, 'page') + ' ' + (members.length === 1 ? 'is' : 'are') + ' in this category.']],
                [list('Pages in category "' + rest + '"', members.map(e => [wikiPlayerLink(e)]), 'This category is empty.')]);
        }
        return null;
    }
