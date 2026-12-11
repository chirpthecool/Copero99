    // ========================================================================
    // Wikipedia theme: a finished career as a footballer's Wikipedia article (the facts; 30c draws them)
    // ========================================================================

    // Everything here comes from the saved career (a Hall of Fame entry): no made-up facts, apart from the birthday Copero
    // doesn't have, which is drawn from the career's seed and says so in its reference
    const WIKI_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    // (a year without 29 February: a made-up birthday never falls on it)
    const WIKI_MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    // Copero's positions: [the infobox's word, in a sentence, Wikipedia's category]
    const WIKI_POSITIONS = {
        GK: ['Goalkeeper', 'goalkeeper', 'goalkeepers'], CB: ['Centre-back', 'centre-back', 'defenders'],
        LB: ['Left-back', 'left-back', 'defenders'], RB: ['Right-back', 'right-back', 'defenders'],
        CDM: ['Defensive midfielder', 'defensive midfielder', 'midfielders'], CM: ['Midfielder', 'central midfielder', 'midfielders'],
        CAM: ['Attacking midfielder', 'attacking midfielder', 'midfielders'], LM: ['Midfielder', 'left midfielder', 'midfielders'],
        RM: ['Midfielder', 'right midfielder', 'midfielders'], LW: ['Winger', 'winger', 'forwards'], RW: ['Winger', 'winger', 'forwards'],
        ST: ['Striker', 'striker', 'forwards']
    };
    // Country -> the word Wikipedia uses for its people ("Brazilian men's footballers"); others say "from <country>"
    const WIKI_DEMONYMS = Object.fromEntries(('Argentina:Argentine|Brazil:Brazilian|Uruguay:Uruguayan|Paraguay:Paraguayan|Chile:Chilean|' +
        'Colombia:Colombian|Peru:Peruvian|Ecuador:Ecuadorian|Bolivia:Bolivian|Venezuela:Venezuelan|Mexico:Mexican|United States:American|' +
        'USA:American|Canada:Canadian|Costa Rica:Costa Rican|Honduras:Honduran|Panama:Panamanian|Jamaica:Jamaican|El Salvador:Salvadoran|' +
        'Guatemala:Guatemalan|Haiti:Haitian|England:English|Scotland:Scottish|Wales:Welsh|Northern Ireland:Northern Irish|' +
        'Republic of Ireland:Irish|Ireland:Irish|France:French|Germany:German|Spain:Spanish|Portugal:Portuguese|Italy:Italian|' +
        'Netherlands:Dutch|Belgium:Belgian|Switzerland:Swiss|Austria:Austrian|Denmark:Danish|Sweden:Swedish|Norway:Norwegian|' +
        'Finland:Finnish|Iceland:Icelandic|Poland:Polish|Czechia:Czech|Czech Republic:Czech|Slovakia:Slovak|Hungary:Hungarian|' +
        'Romania:Romanian|Bulgaria:Bulgarian|Greece:Greek|Turkey:Turkish|Türkiye:Turkish|Croatia:Croatian|Serbia:Serbian|' +
        'Slovenia:Slovenian|Bosnia and Herzegovina:Bosnia and Herzegovina|Montenegro:Montenegrin|North Macedonia:Macedonian|' +
        'Albania:Albanian|Kosovo:Kosovan|Ukraine:Ukrainian|Russia:Russian|Belarus:Belarusian|Georgia:Georgian|Armenia:Armenian|' +
        'Azerbaijan:Azerbaijani|Israel:Israeli|Cyprus:Cypriot|Luxembourg:Luxembourgish|Morocco:Moroccan|Algeria:Algerian|' +
        'Tunisia:Tunisian|Egypt:Egyptian|Nigeria:Nigerian|Ghana:Ghanaian|Senegal:Senegalese|Cameroon:Cameroonian|Ivory Coast:Ivorian|' +
        "Côte d'Ivoire:Ivorian|Mali:Malian|Burkina Faso:Burkinabé|Guinea:Guinean|South Africa:South African|DR Congo:DR Congolese|" +
        'Cape Verde:Cape Verdean|Angola:Angolan|Gabon:Gabonese|Zambia:Zambian|Japan:Japanese|South Korea:South Korean|' +
        'Korea Republic:South Korean|China:Chinese|China PR:Chinese|Australia:Australian|Saudi Arabia:Saudi Arabian|Iran:Iranian|' +
        'Qatar:Qatari|United Arab Emirates:Emirati|Iraq:Iraqi|Jordan:Jordanian|Uzbekistan:Uzbekistani|New Zealand:New Zealand|' +
        'Indonesia:Indonesian|Thailand:Thai|Vietnam:Vietnamese|India:Indian').split('|').map(pair => pair.split(':')));
    // A copy of the Copero game page, the article's one external link
    const WIKI_GAME_URL = 'https://copero.com.ar/juegos/simulador-carrera';

    const wikiDate = (date) => date.d + ' ' + WIKI_MONTHS[date.m - 1] + ' ' + date.y;
    const wikiNumber = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const wikiCount = (n, word, many) => wikiNumber(n) + ' ' + (n === 1 ? word : many || word + 's');
    const wikiList = (items) => (items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]);
    const wikiArticle1 = (word) => (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word;
    // 2026 -> "2026–27" (a new century in full: "2099–2100")
    const wikiSeason = (year) => year + '–' + ((year + 1) % 100 === 0 ? year + 1 : String((year + 1) % 100).padStart(2, '0'));
    // Years at a club, as an infobox writes them: "2026–2030", or "2026–" while it goes on
    const wikiYears = (year0, first, last, open) => (year0 + first) + '–' + (open ? '' : year0 + last + 1);
    // Age on a date: a birthday not yet reached this year doesn't count (29 February counts from 1 March in other years)
    function wikiAgeAt(birth, date) {
        return date.y - birth.y - (date.m < birth.m || (date.m === birth.m && date.d < birth.d) ? 1 : 0);
    }
    // A made-up birthday for a career (Copero has none): a day of the year from its seed, the year from the first season's
    // age on 1 July (the first season starts on 1 July of year0)
    function wikiBirth(seed, firstAge, year0) {
        if (!seed || !Number.isFinite(firstAge)) return null;
        let day = Math.floor(seeded(String(seed) + ':wiki-birth')() * 365);
        let m = 1;
        while (day >= WIKI_MONTH_DAYS[m - 1]) day -= WIKI_MONTH_DAYS[m++ - 1];
        const d = day + 1;
        return { y: year0 - firstAge - (m > 7 || (m === 7 && d > 1) ? 1 : 0), m: m, d: d };
    }
    // An entry's seasons in one shape (numbers null when unknown). The oldest saves have club spells only: one row a season
    function wikiSeasons(entry) {
        const num = (value) => (value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value));
        if (Array.isArray(entry.seasonList)) {
            return entry.seasonList.map((s, i) => {
                const keys = Array.isArray(s.trophies) ? s.trophies.map(String) : [];
                const awardKeys = Array.isArray(s.awards) ? s.awards.map(String) : [];
                const won = Array.isArray(s.won) ? s.won : [];
                const named = (key, at) => ({ key: key, name: String(won[at] || TROPHY_NAMES[key] || prettyName(key)) });
                return { i: i, age: num(s.age), teamId: String(s.teamId || ''), club: String(s.club || clubName(s.teamId)), tier: num(s.tier),
                    loanFrom: s.loanFrom ? String(s.loanFrom) : null, up: !!s.up, apps: num(s.apps), goals: num(s.goals), assists: num(s.assists),
                    cs: num(s.cs), trophies: keys.map((key, k) => named(key, k)), awards: awardKeys.map((key, k) => named(key, keys.length + k)),
                    // 1.3.0 saves: rating, league place, cup runs, Ballon d'Or place, manager (hofStory)
                    ovr: num(s.ovr), pos: num(s.pos), of: num(s.of), runs: Array.isArray(s.runs) ? s.runs.filter(r => Array.isArray(r) && r.length === 3).map(r => r.map(String)) : [],
                    bdo: num(s.bdo), mgr: s.mgr ? String(s.mgr) : '' };
            });
        }
        const out = [];
        for (const stint of Array.isArray(entry.stints) ? entry.stints : []) {
            const from = num(stint.from), to = num(stint.to);
            if (from === null || to === null) continue;
            for (let age = from; age <= Math.min(to, from + 40); age++) {
                out.push({ i: out.length, age: age, teamId: String(stint.teamId || ''), club: String(stint.club || clubName(stint.teamId)), tier: null,
                    loanFrom: null, up: false, apps: null, goals: null, assists: null, cs: null, trophies: [], awards: [], ovr: null, pos: null, of: null, runs: [], bdo: null, mgr: '' });
            }
        }
        return out;
    }
    // A total, or null when any season's number is unknown
    const wikiSum = (seasons, key) => (seasons.some(s => s[key] === null) ? null : seasons.reduce((sum, s) => sum + s[key], 0));
    /**
     * Club spells as the infobox lists them: a spell is the seasons under one contract (a loan's seasons belong to the
     * club that lent you out, listed after it as "→ Club (loan)"); a return to a club is a new spell.
     */
    function wikiSpells(seasons) {
        const spells = [];
        for (const s of seasons) {
            const owner = s.loanFrom || s.teamId;
            let spell = spells[spells.length - 1];
            if (!spell || spell.teamId !== owner) {
                spell = { teamId: owner, club: '', first: s.i, last: s.i, seasons: [], loans: [], returning: spells.some(p => p.teamId === owner) };
                spells.push(spell);
            }
            spell.last = s.i;
            if (!s.loanFrom) {
                spell.seasons.push(s);
                spell.club = s.club;
                continue;
            }
            let loan = spell.loans[spell.loans.length - 1];
            if (!loan || loan.teamId !== s.teamId || loan.last !== s.i - 1) spell.loans.push(loan = { teamId: s.teamId, club: s.club, first: s.i, last: s.i, seasons: [] });
            loan.last = s.i;
            loan.seasons.push(s);
        }
        for (const spell of spells) if (!spell.club) spell.club = clubName(spell.teamId);
        return spells;
    }
    // The club statistics table's blocks: consecutive seasons at one club (a loan is its own block, like on Wikipedia)
    function wikiClubBlocks(seasons) {
        const blocks = [];
        for (const s of seasons) {
            const last = blocks[blocks.length - 1];
            if (last && last.teamId === s.teamId && !!last.loan === !!s.loanFrom) last.seasons.push(s);
            else blocks.push({ teamId: s.teamId, club: s.club, loan: !!s.loanFrom, seasons: [s] });
        }
        return blocks;
    }
    // Honours, as Wikipedia groups them: each club (in the order you played for them), the country, then individual
    // awards. A season-long title is "2027–28"; a summer tournament and the Ballon d'Or are the year the season ended
    const WIKI_YEAR_AWARDS = ['ballon_dor', 'golden_ball'];
    function wikiHonours(entry, seasons, year0) {
        const groups = [];
        const group = (key, title) => {
            let found = groups.find(g => g.key === key);
            if (!found) groups.push(found = { key: key, title: title, items: [] });
            return found;
        };
        // (key: the trophy's key, for its link: a domestic title's page is per country)
        const add = (g, name, label, key) => {
            let item = g.items.find(it => it.name === name);
            if (!item) g.items.push(item = { name: name, years: [], key: key || '' });
            item.years.push(label);
        };
        for (const s of seasons) {
            const label = wikiSeason(year0 + s.i), endYear = String(year0 + s.i + 1);
            for (const t of s.trophies) {
                if (NATIONAL_TROPHIES.indexOf(t.key) >= 0) add(group('nation', entry.country || 'National team'), t.name, endYear, t.key);
                else add(group('club:' + s.teamId, s.club), t.name, label, t.key);
            }
            for (const a of s.awards) add(group('individual', 'Individual'), a.name, WIKI_YEAR_AWARDS.indexOf(a.key) >= 0 ? endYear : label, a.key);
        }
        // The oldest saves only counted each club's trophies
        if (!Array.isArray(entry.seasonList)) {
            for (const stint of Array.isArray(entry.stints) ? entry.stints : []) {
                for (const name of Object.keys(stint.won || {})) add(group('club:' + stint.teamId, String(stint.club || '')), name, '×' + (Number(stint.won[name]) || 1));
            }
        }
        // Individual awards after the country, whatever came first
        return groups.filter(g => g.key !== 'individual').concat(groups.filter(g => g.key === 'individual'));
    }
    // Text runs: plain text, {b} bold, {a, to} a link to an entity (30d), {ref} a citation

    /**
     * A Hall of Fame entry as a Wikipedia article: title, infobox, sections (flat, with levels and numbers), references,
     * categories. options.now ({y, m, d}) is the date the article is written (the end of the last season when left out);
     * options.others is the rest of the Hall of Fame (for a hatnote when two careers share a name); options.active writes a
     * career that is still going (open years, "plays").
     */
    function wikiArticle(entry, options) {
        const opts = options || {};
        const name = String(entry.name || 'Unknown');
        const year0 = Number.isFinite(Number(entry.year0)) && Number(entry.year0) > 0 ? Number(entry.year0) : CAREER_START_YEAR;
        const seasons = wikiSeasons(entry);
        const active = !!opts.active;
        const n = seasons.length;
        const asOf = opts.now || { y: year0 + Math.max(n, 1), m: 6, d: 30 };
        const birth = wikiBirth(entry.seed, n ? seasons[0].age : NaN, year0);
        const pos = WIKI_POSITIONS[entry.position] || [String(entry.position || 'Footballer'), 'footballer', ''];
        const keeper = entry.position === 'GK';
        const country = String(entry.country || '');
        const demonym = WIKI_DEMONYMS[country] || '';
        const spells = wikiSpells(seasons);
        const blocks = wikiClubBlocks(seasons);
        const national = (Array.isArray(entry.national) ? entry.national : [])
            .map(p => ({ from: Number(p.from), to: Number(p.to), apps: Number(p.apps) || 0, goals: Number(p.goals) || 0 }))
            .filter(p => Number.isFinite(p.from) && Number.isFinite(p.to));
        const caps = Number(entry.ntApps) || national.reduce((sum, p) => sum + p.apps, 0);
        const ntGoals = Number(entry.ntGoals) || national.reduce((sum, p) => sum + p.goals, 0);
        const honours = wikiHonours(entry, seasons, year0);
        const apps = wikiSum(seasons, 'apps'), goals = wikiSum(seasons, 'goals'), assists = wikiSum(seasons, 'assists');
        // A season's index from an age (call-up periods are saved by age)
        const indexAt = (age) => {
            const found = seasons.find(s => s.age === age);
            return found ? found.i : n && seasons[0].age !== null ? age - seasons[0].age : null;
        };
        const periodYears = (p) => {
            const a = indexAt(p.from), b = indexAt(p.to);
            return a === null || b === null ? '—' : a === b ? wikiSeason(year0 + a) : (year0 + a) + '–' + (year0 + b + 1);
        };
        const nationWins = honours.filter(g => g.key === 'nation').flatMap(g => g.items);
        const main = spells.slice().sort((p, q) => q.seasons.length - p.seasons.length)[0];

        // The words (30e): a seeded early life, then the career told from the saved seasons
        const early = n && spells.length ? wikiEarlyLife({ name: name, seed: entry.seed, country: country, code: String(entry.code || ''), birth: birth,
            firstClub: { teamId: spells[0].teamId, club: spells[0].club }, firstAge: seasons[0].age, keeper: keeper, position: entry.position }) : null;
        const prose = wikiProse({ entry: entry, name: name, seasons: seasons, spells: spells, year0: year0, keeper: keeper, pos: pos, country: country,
            code: String(entry.code || ''), demonym: demonym, honours: honours, national: national, caps: caps, ntGoals: ntGoals, nationWins: nationWins,
            apps: apps, goals: goals, assists: assists, active: active, birth: birth, indexAt: indexAt, early: early });

        // Links: each entity linked the first time the lead names it, and again the first time the body does (30d)
        const registry = wikiArticleRegistry({ seasons: seasons, country: country, code: String(entry.code || '') });
        const leadSeen = new Set(), bodySeen = new Set();
        const lead = prose.lead.map(p => wikiLinkRuns(p, registry, leadSeen));
        const paras = (list) => list.map(p => ({ p: wikiLinkRuns(p, registry, bodySeen) }));

        // Sections (flat: level 2 = a section, 3 and 4 its parts); empty ones are never added, so the numbers stay in order
        const sections = [];
        const section = (level, title, content) => sections.push({ level: level, title: title, blocks: content || [] });
        if (early) {
            const blocks = paras(early.paragraphs);
            blocks[0].p.push({ ref: 'early' });
            section(2, 'Early life', blocks);
        }
        if (n) {
            section(2, 'Club career');
            spells.forEach((spell, k) => {
                section(3, spell.returning ? 'Return to ' + spell.club : spell.club, paras(prose.spells[k].paragraphs));
                spell.loans.forEach((loan, j) => section(4, 'Loan to ' + loan.club, paras(prose.spells[k].loans[j].paragraphs)));
            });
        }
        if (prose.international) section(2, 'International career', paras(prose.international));
        if (prose.style) section(2, 'Style of play', paras(prose.style));
        if (prose.legacy) section(2, 'Legacy', paras(prose.legacy));
        if (n || national.length) {
            section(2, 'Career statistics');
            if (n) section(3, 'Club', [{ table: 'club' }]);
            if (national.length) section(3, 'International', [{ table: 'national' }]);
        }
        if (honours.length) section(2, 'Honours', [{ honours: true }]);
        section(2, 'References', [{ refs: true }]);
        section(2, 'External links', [{ links: [[WIKI_GAME_URL, 'Copero career simulator']] }]);
        // Anchors (Wikipedia's: spaces as _, a repeat gets _2) and numbers ("2.1")
        const used = {};
        const count = [0, 0, 0];
        for (const s of sections) {
            const base = s.title.replace(/\s+/g, '_');
            used[base] = (used[base] || 0) + 1;
            s.anchor = used[base] > 1 ? base + '_' + used[base] : base;
            count[s.level - 2]++;
            for (let l = s.level - 1; l < 3; l++) count[l] = 0;
            s.number = count.slice(0, s.level - 1).join('.');
        }

        // References: placeholders, each one said to be generated (the article cites them in this order)
        const span = n ? wikiSeason(year0) + ' to ' + wikiSeason(year0 + n - 1) : '';
        const refs = { birth: "Placeholder reference: made up for this article from the career's seed, since the game has no birthdays.",
            early: "Placeholder reference: the early life is made up for this article from the career's seed and nationality; the game has no life stories.",
            club: 'Placeholder reference: club appearances and goals from the career simulator’s season records' + (span ? ', ' + span : '') + '.',
            national: 'Placeholder reference: caps and goals for ' + (country || 'the national team') + ' from the career simulator’s national team record.',
            honours: 'Placeholder reference: titles and awards from the career simulator’s trophy case.' };

        // Infobox
        const total = { apps: apps, goals: goals };
        const senior = [];
        spells.forEach((spell, k) => {
            const open = active && k === spells.length - 1;
            senior.push({ years: wikiYears(year0, spell.first, spell.last, open), club: spell.club, teamId: spell.teamId, loan: false,
                apps: wikiSum(spell.seasons, 'apps'), goals: wikiSum(spell.seasons, 'goals') });
            for (const loan of spell.loans) {
                senior.push({ years: wikiYears(year0, loan.first, loan.last, open && loan.last === n - 1), club: loan.club, teamId: loan.teamId, loan: true,
                    apps: wikiSum(loan.seasons, 'apps'), goals: wikiSum(loan.seasons, 'goals') });
            }
        });
        // The national team's years: from the first call-up's season to the end of the last one's
        const ntFrom = national.length ? indexAt(national[0].from) : null, ntTo = national.length ? indexAt(national[national.length - 1].to) : null;
        const ntRow = caps > 0 && country ? [{ years: ntFrom === null || ntTo === null ? '—' : wikiYears(year0, ntFrom, ntTo, active && ntTo === n - 1),
            team: country, apps: caps, goals: ntGoals }] : [];
        const personal = [];
        if (birth) personal.push(['Date of birth', [wikiDate(birth) + ' (age ' + wikiAgeAt(birth, asOf) + ')', { ref: 'birth' }]]);
        // (the early life's birthplace: a red link, there is no page for a city)
        if (early && early.city) personal.push(['Place of birth', [{ a: early.city, to: 'place:' + early.city + ', ' + country }].concat(country ? [', ', { a: country, to: 'country:' + entry.code }] : [])]);
        if (entry.position) personal.push(['Position', [pos[0]]]);
        if (active && n) {
            personal.push(['Current team', [{ a: seasons[n - 1].club, to: 'club:' + seasons[n - 1].teamId }]]);
            if (Number(entry.number) > 0) personal.push(['Number', [String(Number(entry.number))]]);
        }
        // Copero's shirt (as on the Icon card): the main club's colour, or the country's own kit; the name and number on its back
        const kitTeam = main && gameData.teams[main.teamId];
        const kitSide = main ? main.club : country;
        const shirtNumber = Number(entry.number) > 0 ? Number(entry.number) : 10;
        const infobox = {
            name: name,
            kit: kitSide ? {
                entity: main ? kitTeam && { primary_color: kitTeam.color } : gameData.kits[entry.code],
                name: entry.name,
                number: shirtNumber,
                alt: 'Kit: the back of a ' + kitSide + ' home shirt, with ' + entry.name + ' across the shoulders and the number ' + shirtNumber,
                // Only a recorded number goes in the caption (the shirt shows Copero's 10 without one)
                caption: Number(entry.number) > 0 ? name + "'s number " + shirtNumber + ' in the ' + kitSide + ' home kit' : name + "'s " + kitSide + ' home kit',
            } : null,
            personal: personal,
            senior: senior,
            total: senior.length > 1 ? total : null,
            national: ntRow,
            medals: nationWins.length ? { country: country, items: nationWins } : null,
            asOf: wikiDate(asOf)
        };

        // Categories: the same kinds of lists a real footballer's article ends with
        const categories = [];
        if (birth) categories.push(birth.y + ' births');
        categories.push('Living people');
        categories.push(demonym ? demonym + " men's footballers" : country ? "Men's footballers from " + country : "Men's footballers");
        if (caps > 0 && country) categories.push(country + " men's international footballers");
        if (pos[2]) categories.push("Men's association football " + pos[2]);
        for (const club of [...new Set(seasons.map(s => s.club))]) categories.push(club + ' players');
        const abroad = [...new Set(seasons.map(s => (gameData.teams[s.teamId] || {}).country).filter(code => code && code !== entry.code))]
            .map(code => (gameData.countries[code] || {}).name).filter(Boolean);
        if (abroad.length) categories.push((demonym ? demonym + ' expatriate' : 'Expatriate') + " men's footballers");
        for (const place of abroad) categories.push("Expatriate men's footballers in " + place);
        if (seasons.some(s => s.awards.some(a => a.key === 'ballon_dor'))) categories.push("Ballon d'Or winners");
        if (nationWins.some(it => it.name === TROPHY_NAMES.world_cup)) categories.push('FIFA World Cup-winning players');

        // Hatnote: another career in the Hall of Fame with the same name
        const other = (Array.isArray(opts.others) ? opts.others : []).find(e => e && e.seed !== entry.seed && String(e.name || '').toLowerCase() === name.toLowerCase());
        let hatnote = null;
        if (other) {
            const otherSeasons = Array.isArray(other.seasonList) ? other.seasonList : [];
            const otherBirth = wikiBirth(other.seed, otherSeasons.length ? Number(otherSeasons[0].age) : NaN, Number(other.year0) || CAREER_START_YEAR);
            const born = otherBirth ? ' born ' + otherBirth.y : '';
            hatnote = { text: 'For the ' + (WIKI_DEMONYMS[other.country] ? WIKI_DEMONYMS[other.country] + ' ' : '') + 'footballer' + born + ', see ',
                link: name + ' (footballer,' + (born || ' other') + ')', entry: other };
        }

        return { name: name, title: name, birth: birth, asOf: asOf, active: active, keeper: keeper, year0: year0, seasons: seasons,
            blocks: blocks, national: national.map(p => Object.assign({ years: periodYears(p) }, p)), country: country,
            lead: lead, infobox: infobox, sections: sections, honours: honours, refs: refs, categories: categories, hatnote: hatnote, article: true };
    }
