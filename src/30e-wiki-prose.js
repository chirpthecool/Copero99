    // ========================================================================
    // Wikipedia theme: the article's prose (lead, early life, club and international career, style of play, legacy)
    // ========================================================================

    // Every claim comes from the saved career. The early life is the one invented part (like the birthday): drawn from
    // the career's seed and kept in line with the nationality and the first club. The wording is drawn from the seed too,
    // so a career always reads the same and two careers rarely read alike. Runs: text, {b}, {a, to} (a link to an entity
    // key, see 30d), {ref}. Names of competitions and awards stay plain text: wikiLinkRuns links them.

    // A few real cities for each country (FIFA code), for the birthplace; a country without a list gets no city
    const WIKI_PLACES = Object.fromEntries(('ARG:Buenos Aires,Rosario,Córdoba,La Plata,Mendoza,Avellaneda,Mar del Plata|' +
        'BRA:São Paulo,Rio de Janeiro,Belo Horizonte,Porto Alegre,Salvador,Recife,Fortaleza,Curitiba|URU:Montevideo,Salto,Paysandú,Rivera|' +
        'PAR:Asunción,Luque,Ciudad del Este,Encarnación|CHI:Santiago,Valparaíso,Concepción,Antofagasta|COL:Bogotá,Medellín,Cali,Barranquilla|' +
        'PER:Lima,Callao,Arequipa,Trujillo|ECU:Guayaquil,Quito,Esmeraldas|BOL:La Paz,Santa Cruz de la Sierra,Cochabamba|' +
        'VEN:Caracas,Maracaibo,Barquisimeto|MEX:Mexico City,Guadalajara,Monterrey,Puebla,Toluca|USA:Los Angeles,Houston,Chicago,Seattle,Dallas|' +
        'CAN:Toronto,Vancouver,Montreal,Edmonton|CRC:San José,Alajuela,Heredia|HON:Tegucigalpa,San Pedro Sula,La Ceiba|PAN:Panama City,Colón|' +
        'JAM:Kingston,Spanish Town,Montego Bay|SLV:San Salvador,Santa Ana|GUA:Guatemala City,Quetzaltenango|HAI:Port-au-Prince,Cap-Haïtien|' +
        'NCA:Managua,León|ENG:London,Manchester,Liverpool,Birmingham,Leeds,Sheffield,Newcastle upon Tyne|SCO:Glasgow,Edinburgh,Aberdeen,Dundee|' +
        'WAL:Cardiff,Swansea,Newport,Wrexham|NIR:Belfast,Derry,Lisburn|IRL:Dublin,Cork,Limerick,Galway|' +
        'FRA:Paris,Marseille,Lyon,Lille,Bordeaux,Toulouse,Nantes|GER:Berlin,Munich,Hamburg,Dortmund,Cologne,Frankfurt,Gelsenkirchen|' +
        'ESP:Madrid,Barcelona,Seville,Valencia,Bilbao,Málaga,Zaragoza|POR:Lisbon,Porto,Braga,Coimbra,Setúbal,Funchal|' +
        'ITA:Rome,Milan,Naples,Turin,Genoa,Florence,Palermo|NED:Amsterdam,Rotterdam,Eindhoven,Utrecht,Groningen|' +
        'BEL:Brussels,Antwerp,Liège,Ghent,Charleroi|SUI:Zürich,Geneva,Basel,Bern,Lausanne|AUT:Vienna,Graz,Linz,Salzburg|' +
        'DEN:Copenhagen,Aarhus,Odense,Aalborg|SWE:Stockholm,Gothenburg,Malmö,Uppsala|NOR:Oslo,Bergen,Trondheim,Stavanger|' +
        'FIN:Helsinki,Tampere,Turku|ISL:Reykjavík,Akureyri|POL:Warsaw,Kraków,Łódź,Poznań,Gdańsk,Wrocław|CZE:Prague,Brno,Ostrava,Plzeň|' +
        'SVK:Bratislava,Košice,Žilina|HUN:Budapest,Debrecen,Győr|ROU:Bucharest,Cluj-Napoca,Craiova,Timișoara,Constanța|' +
        'BUL:Sofia,Plovdiv,Varna|GRE:Athens,Thessaloniki,Piraeus,Patras|TUR:Istanbul,Ankara,İzmir,Trabzon,Bursa|' +
        'CRO:Zagreb,Split,Rijeka,Osijek|SRB:Belgrade,Novi Sad,Niš,Kragujevac|SVN:Ljubljana,Maribor,Celje|BIH:Sarajevo,Mostar,Tuzla,Zenica|' +
        'MNE:Podgorica,Nikšić|MKD:Skopje,Bitola|ALB:Tirana,Durrës,Shkodër|KVX:Pristina,Prizren|UKR:Kyiv,Kharkiv,Odesa,Lviv,Dnipro|' +
        'RUS:Moscow,Saint Petersburg,Kazan,Rostov-on-Don,Samara|BLR:Minsk,Gomel,Brest|GEO:Tbilisi,Kutaisi,Batumi|ARM:Yerevan,Gyumri|' +
        "AZE:Baku,Ganja|ISR:Tel Aviv,Haifa,Jerusalem,Be'er Sheva|CYP:Nicosia,Limassol,Larnaca|LUX:Luxembourg City,Esch-sur-Alzette|" +
        'MAR:Casablanca,Rabat,Marrakesh,Fez,Tangier|ALG:Algiers,Oran,Constantine|TUN:Tunis,Sfax,Sousse|EGY:Cairo,Alexandria,Port Said|' +
        'NGA:Lagos,Abuja,Kano,Enugu,Port Harcourt|GHA:Accra,Kumasi,Tamale,Cape Coast|SEN:Dakar,Thiès,Saint-Louis,Ziguinchor|' +
        'CMR:Yaoundé,Douala,Bafoussam|CIV:Abidjan,Bouaké,Yamoussoukro|MLI:Bamako,Ségou,Sikasso|BFA:Ouagadougou,Bobo-Dioulasso|' +
        'GUI:Conakry,Kankan|RSA:Johannesburg,Cape Town,Durban,Pretoria|COD:Kinshasa,Lubumbashi|CPV:Praia,Mindelo|ANG:Luanda,Benguela|' +
        'GAB:Libreville,Port-Gentil|ZAM:Lusaka,Kitwe,Ndola|JPN:Tokyo,Osaka,Yokohama,Saitama,Shizuoka,Kobe|KOR:Seoul,Busan,Incheon,Daegu,Suwon|' +
        'CHN:Beijing,Shanghai,Guangzhou,Dalian,Wuhan|AUS:Sydney,Melbourne,Brisbane,Perth,Adelaide|KSA:Riyadh,Jeddah,Dammam|' +
        'IRN:Tehran,Isfahan,Tabriz,Mashhad|QAT:Doha,Al Rayyan|UAE:Dubai,Abu Dhabi,Sharjah,Al Ain|IRQ:Baghdad,Basra,Erbil|' +
        'JOR:Amman,Irbid,Zarqa|UZB:Tashkent,Samarkand,Namangan|NZL:Auckland,Wellington,Christchurch|IDN:Jakarta,Surabaya,Bandung,Medan|' +
        'THA:Bangkok,Chiang Mai,Buriram|VIE:Hanoi,Ho Chi Minh City,Haiphong|IND:Kolkata,Goa,Bengaluru,Kochi')
        .split('|').map(pair => [pair.slice(0, 3), pair.slice(4).split(',')]));
    // Countries where boys often start with futsal
    const WIKI_FUTSAL = ['BRA', 'POR', 'ESP', 'ARG', 'URU', 'PAR'];
    const WIKI_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    const WIKI_ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
    // Numbers under ten in words, as Wikipedia writes them
    const wikiWord = (n) => (n >= 0 && n < 10 ? WIKI_WORDS[n] : wikiNumber(n));
    const wikiWords = (n, word, many) => wikiWord(n) + ' ' + (n === 1 ? word : many || word + 's');
    const wikiOrdinal = (n) => WIKI_ORDINALS[n] || n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th');
    const wikiTimes = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : wikiWord(n) + ' times');
    const wikiCap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    // "the Premier League", but "La Liga" and "Serie A" (leagues Wikipedia writes without "the")
    const wikiThe = (title) => (/^(La ?Liga|Serie [A-Z]|Ligue \d|Liga MX|Allsvenskan|Eliteserien|Ekstraklasa|Veikkausliiga|Superettan|Superligaen)\b/i.test(title) ? '' : 'the ') + title;
    const wikiTheList = (titles) => wikiList(titles.map(wikiThe));
    // €120,000,000 -> "€120 million"
    const wikiMoney = (n) => (n >= 1e9 ? '€' + (n / 1e9).toFixed(1).replace(/\.0$/, '') + ' billion' : n >= 1e6 ? '€' + Math.round(n / 1e6) + ' million' : '€' + wikiNumber(Math.round(n / 1e3)) + ',000');
    // Run lists joined into one paragraph, a space between sentences
    function wikiPara(sentences) {
        const out = [];
        for (const sentence of sentences) {
            if (!sentence || !sentence.length) continue;
            if (out.length) out.push(' ');
            out.push(...sentence);
        }
        return out;
    }

    /**
     * The seeded early life: birthplace, family, how football started, the academy. ctx: name, seed, country, code, birth,
     * firstClub ({teamId, club}), firstAge, keeper, position. Returns {paragraphs, youth} (youth = the club whose academy he
     * joined, for the club career's first line) or null when there is nothing to tell.
     */
    function wikiEarlyLife(ctx) {
        if (!ctx.seed) return null;
        const rng = seeded(String(ctx.seed) + ':wiki-early');
        const pickOne = (list) => list[Math.floor(rng() * list.length)];
        const places = WIKI_PLACES[ctx.code] || [];
        const city = places.length ? pickOne(places) : '';
        const out = [];

        // Birth and family (no names: a made-up relative would be a made-up person)
        const children = 1 + Math.floor(rng() * 4);
        const place = (k) => (k ? (rng() < 0.5 ? 'the youngest' : 'the eldest') : 'the only child');
        const order = children === 1 ? place(0) : children === 2 ? place(1) : pickOne(['the youngest', 'the eldest', 'the ' + wikiOrdinal(2)]);
        const jobs = ['a bus driver', 'a schoolteacher', 'a nurse', 'a mechanic', 'a shopkeeper', 'a factory worker', 'an electrician', 'a cook',
            'a lorry driver', 'a hairdresser', 'a postal worker', 'a builder', 'a pharmacist', 'a fisherman', 'a security guard', 'an accountant'];
        const father = pickOne(jobs), mother = pickOne(jobs.filter(job => job !== father));
        const where = city ? [' in ', { a: city, to: 'place:' + city + ', ' + ctx.country }, ctx.country ? ', ' + ctx.country : ''] : ctx.country ? [' in ', { a: ctx.country, to: 'country:' + ctx.code }] : [];
        const born = ctx.birth ? ' on ' + wikiDate(ctx.birth) : '';
        const siblings = children === 1 ? 'the only child of ' + father + ' and ' + mother : order + ' of ' + wikiWord(children) + ' children of ' + father + ' and ' + mother;
        const first = pickOne([
            () => [ctx.name + ' was born' + born].concat(where, [', ' + siblings + '.']),
            () => (city ? ['Born' + born + ' in ', { a: city, to: 'place:' + city + ', ' + ctx.country }, ', ' + ctx.name + ' was ' + siblings + '.']
                : [ctx.name + ' was born' + born].concat(where, ['. He was ' + siblings + '.']))
        ])();
        const family = [];
        const relative = pickOne(['father', 'grandfather', 'older brother', 'uncle']);
        const relativeOk = relative !== 'older brother' || (children > 1 && order !== 'the eldest');
        family.push(first);
        if (relativeOk && rng() < 0.6) {
            family.push(pickOne([
                ['His ' + relative + ' had played amateur football and took him to his first training session when he was ' + wikiWord(5 + Math.floor(rng() * 3)) + '.'],
                ['Football ran in the family: his ' + relative + ' had played at amateur level and coached a local youth side.'],
                ['It was his ' + relative + ', a keen amateur player, who first took him to a club.']
            ]));
        }
        out.push(wikiPara(family));

        // How football started, and a club he followed (a real club of his country's top flight, picked by the seed)
        const start = [];
        const home = Object.keys(gameData.teams).filter(id => gameData.teams[id].country === ctx.code && Number(gameData.teams[id].tier) === 1)
            .sort((a, b) => ((gameData.teams[b].rep || [])[2] || 0) - ((gameData.teams[a].rep || [])[2] || 0) || (a < b ? -1 : 1)).slice(0, 6);
        const supported = home.length && rng() < 0.7 ? home[Math.floor(rng() * home.length)] : null;
        const began = WIKI_FUTSAL.indexOf(ctx.code) >= 0 && rng() < 0.6 ? 'Like many children in ' + ctx.country + ', he started out playing futsal'
            : city && rng() < 0.5 ? 'He learned the game on the streets and public pitches of ' + city
                : pickOne(['He played for his school team from an early age', 'He began playing organised football with a neighbourhood side',
                    'He started playing for a local amateur club at the age of ' + wikiWord(6 + Math.floor(rng() * 3))]);
        const fan = supported && { a: gameData.teams[supported].name, to: 'club:' + supported };
        start.push(!fan ? [began + '.'] : pickOne([[began + ', and grew up supporting ', fan, '.'],
            [began + '. As a boy he followed ', fan, ', and went to their matches with his family whenever he could.']]));
        // A memorable detail: a position change, a rejection or school
        const earlier = { ST: 'a winger', LW: 'a full-back', RW: 'a full-back', CAM: 'a striker', CM: 'a forward', CDM: 'a central midfielder',
            CB: 'a defensive midfielder', LB: 'a winger', RB: 'a winger', LM: 'a full-back', RM: 'a full-back' }[ctx.position];
        const switchAge = 10 + Math.floor(rng() * 4);
        start.push(pickOne([
            ctx.keeper ? ['He began as an outfield player and only went in goal at the age of ' + wikiWord(switchAge) + ', when his team’s regular goalkeeper was injured.'] : null,
            earlier ? ['Until the age of ' + wikiNumber(switchAge + 2) + ' he played as ' + earlier + ', before a youth coach moved him to the position he would play throughout his career.'] : null,
            ['At ' + wikiWord(switchAge - 1) + ' he was turned down after a trial with a bigger club, having been judged too small.'],
            ['Alongside training, he finished secondary school before turning professional.']
        ].filter(Boolean)));
        out.push(wikiPara(start));

        // The academy: the first club's, at home or abroad (the club career picks up from here)
        let youth = null;
        if (ctx.firstClub && ctx.firstClub.teamId && Number.isFinite(ctx.firstAge)) {
            const team = gameData.teams[ctx.firstClub.teamId];
            const abroad = team && team.country && ctx.code && team.country !== ctx.code;
            const clubLink = { a: ctx.firstClub.club, to: 'club:' + ctx.firstClub.teamId };
            const joinAge = abroad ? Math.max(12, ctx.firstAge - 1 - Math.floor(rng() * 2)) : Math.min(ctx.firstAge - 2, 9 + Math.floor(rng() * 4));
            const academy = [];
            if (abroad) {
                const there = (gameData.countries[team.country] || {}).name;
                academy.push(['At ' + wikiNumber(joinAge) + ' he moved' + (there ? ' to ' : '')].concat(there ? [{ a: there, to: 'country:' + team.country }] : [],
                    [' to join the youth academy of ', clubLink, pickOne([', after a scout saw him at a youth tournament.', ', who had followed him for a year.', '.'])]));
            } else {
                academy.push(pickOne([
                    () => ['He joined the youth academy of ', clubLink, ' at the age of ' + wikiWord(joinAge) + (rng() < 0.5 ? ', after a successful trial.' : '.')],
                    () => ['A scout from ', clubLink, ' spotted him at a local tournament, and he joined the club’s academy at ' + wikiWord(joinAge) + '.'],
                    () => ['At ' + wikiWord(joinAge) + ', he was taken into the academy of ', clubLink, '.']
                ])());
            }
            academy.push([pickOne(['He progressed through the club’s youth teams', 'He rose through the age groups', 'He spent the following years in the club’s youth sides']) +
                ' and signed his first professional contract with them at ' + wikiNumber(ctx.firstAge) + '.']);
            out.push(wikiPara(academy));
            youth = { teamId: ctx.firstClub.teamId, abroad: !!abroad };
        }
        return { paragraphs: out, youth: youth, supported: supported, city: city };
    }

    /**
     * The lead, the club career (one entry a spell, with its loans), the international career and the style of play,
     * as paragraphs of runs. c: wikiArticle's facts (name, seasons, spells, year0, keeper, pos, country, code, honours,
     * national, caps, ntGoals, nationWins, apps, goals, assists, active, indexAt, entry, early).
     */
    function wikiProse(c) {
        const rng = seeded(String(c.entry.seed || c.name) + ':wiki-prose');
        const last = {};
        // One of a slot's wordings (falsy ones left out), never the one used last time for that slot
        const pick = (slot, options) => {
            const list = options.filter(Boolean);
            if (!list.length) return [];
            let k = Math.floor(rng() * list.length);
            if (list.length > 1 && k === last[slot]) k = (k + 1) % list.length;
            last[slot] = k;
            return typeof list[k] === 'function' ? list[k]() : list[k];
        };
        const name = c.name;
        const season = (i) => wikiSeason(c.year0 + i);
        const club = (id, text) => ({ a: text, to: 'club:' + id });
        const nation = () => ({ a: c.country, to: 'nation:' + c.country });
        const leagueOf = (s) => (s.tier !== null && s.teamId && gameData.teams[s.teamId] ? trophyName('league', s.teamId, s.tier) : '');
        const countryOf = (id) => (gameData.teams[id] || {}).country || '';
        const countryName = (code) => (gameData.countries[code] || {}).name || '';
        const clubWins = (s) => s.trophies.filter(t => NATIONAL_TROPHIES.indexOf(t.key) < 0);
        const known = (list, key) => list.length && list.every(s => s[key] !== null);
        const scoreWord = c.keeper ? ['clean sheet', 'clean sheets', 'cs'] : ['goal', 'goals', 'goals'];
        const record = (list) => {
            const apps = wikiSum(list, 'apps'), score = wikiSum(list, scoreWord[2]);
            return apps === null || score === null ? null : { apps: apps, score: score };
        };
        const ballons = c.seasons.filter(s => s.awards.some(a => a.key === 'ballon_dor'));
        const podiums = c.seasons.filter(s => s.bdo >= 2 && s.bdo <= 3);
        const nominated = c.seasons.filter(s => s.bdo > 0);
        const boots = c.seasons.filter(s => s.awards.some(a => a.key === 'golden_boot'));
        const trophyTotal = c.honours.filter(g => g.key !== 'individual').reduce((sum, g) => sum + g.items.reduce((t, it) => t + it.years.length, 0), 0);
        const lastIndex = c.seasons.length - 1;
        const endYear = c.seasons.length ? c.year0 + lastIndex + 1 : null;
        const retireAge = Number(c.entry.retiredAt) || (c.seasons.length ? c.seasons[lastIndex].age : null);
        const mentioned = new Set();

        // ---- Club career, spell by spell
        let firstHonour = true;
        const spellTexts = c.spells.map((spell, k) => {
            const at = spell.seasons;
            const lines = [];
            const s0 = at[0] || c.seasons[spell.first];
            const link = club(spell.teamId, spell.club);
            const league = leagueOf(s0);
            const tierWord = s0.tier > 1 ? ', then in the ' + (['', '', 'second', 'third', 'fourth'][s0.tier] || 'lower') + ' tier' : '';
            const there = countryOf(spell.teamId);
            const homeCountry = c.code;
            if (k === 0 && s0.loanFrom) {
                lines.push([name + ' turned professional with ', link, ' in ' + (c.year0 + spell.first) + ' and was loaned out for his first senior season.']);
            } else if (k === 0) {
                const youth = c.early && c.early.youth && c.early.youth.teamId === spell.teamId;
                lines.push(pick('debut', [
                    youth && (() => ['Having come through the academy, ' + name + ' made his senior debut for ', link, ' in the ' + season(spell.first) + ' season' + (s0.age !== null ? ', aged ' + s0.age : '') + '.']),
                    () => [name + ' began his senior career with ', link, (league ? ' in ' + wikiThe(league) : '') + ', making his first-team debut in ' + season(spell.first) + (s0.age !== null ? ' at the age of ' + s0.age : '') + '.'],
                    () => [name + ' broke into the first team at ', link, ' in ' + season(spell.first) + (s0.age !== null ? ', when he was ' + s0.age : '') + '.']
                ]));
            } else {
                const prev = c.spells[k - 1];
                const years = prev.last - prev.first + 1;
                const abroad = there && homeCountry && there !== homeCountry && countryOf(prev.teamId) === homeCountry;
                const home = there && homeCountry && there === homeCountry && countryOf(prev.teamId) !== homeCountry;
                // One aside at most: the boyhood club, a move abroad or home, or the division
                const extra = c.early && c.early.supported === spell.teamId ? [', the club he had supported as a boy']
                    : abroad && !c.spells.slice(0, k).some(p => countryOf(p.teamId) !== homeCountry) ? [', his first move abroad']
                        : home ? [', returning to ', { a: countryName(homeCountry) || c.country, to: 'country:' + homeCountry }] : tierWord ? [tierWord] : [];
                if (spell.returning) {
                    lines.push(pick('return', [
                        () => [name + ' returned to ', link, ' in ' + (c.year0 + spell.first) + ', ' + wikiWords(spell.first - (c.spells.slice(0, k).reverse().find(p => p.teamId === spell.teamId) || prev).last - 1 || 1, 'season') + ' after leaving.'],
                        () => ['In ' + (c.year0 + spell.first) + ' he went back to ', link, '.']
                    ]));
                } else {
                    lines.push(pick('move', [
                        () => ['In the summer of ' + (c.year0 + spell.first) + ', ' + name + ' left ', club(prev.teamId, prev.club), ' for ', link].concat(extra, ['.']),
                        () => ['After ' + wikiWords(years, 'season') + ' at ', club(prev.teamId, prev.club), ', he joined ', link].concat(extra, [' ahead of the ' + season(spell.first) + ' season.']),
                        () => ['On 1 July ' + (c.year0 + spell.first) + ', ' + name + ' signed for ', link].concat(extra.length ? extra : league ? [' of ' + wikiThe(league)] : [], ['.'])
                    ]));
                }
            }
            if (s0.mgr && !mentioned.has(s0.mgr) && k > 0 && rng() < 0.6) {
                mentioned.add(s0.mgr);
                lines.push(pick('coach', [
                    ['The manager at the time was ', { a: s0.mgr, to: 'person:' + s0.mgr }, '.'],
                    ['At the club he played under manager ', { a: s0.mgr, to: 'person:' + s0.mgr }, '.']
                ]));
            }
            // The first season
            if (at.length && s0.apps !== null && !s0.loanFrom) {
                const n0 = c.keeper ? s0.cs : s0.goals;
                const what = n0 > 0 ? wikiWords(n0, scoreWord[0], scoreWord[1]) : '';
                const and = what ? (c.keeper ? ' and kept ' : ' and scored ') + what : '';
                const andIng = what ? (c.keeper ? ' and keeping ' : ' and scoring ') + what : '';
                if (s0.apps < 10) lines.push(pick('first', [['He played only ' + wikiWords(s0.apps, 'match', 'matches') + ' in his first season' + and + '.'], ['Chances were limited at first, with ' + wikiWords(s0.apps, 'appearance') + ' in his debut season.']]));
                else if (s0.apps < 25) lines.push(pick('first', [['He made ' + wikiWords(s0.apps, 'appearance') + and + ' in his first season.'], ['His first season brought ' + wikiWords(s0.apps, 'appearance') + (what ? ' and ' + what : '') + '.']]));
                else lines.push(pick('first', [['He was a regular from the start, playing ' + s0.apps + ' matches' + andIng + ' in his first season.'], ['He went straight into the side, making ' + s0.apps + ' appearances' + andIng + '.']]));
            }
            // The seasons worth telling: trophies, promotion, finals, a Ballon d'Or place, the best scoring season
            const best = !c.keeper && known(at, 'goals') && at.length > 1 ? at.slice().sort((p, q) => q.goals - p.goals || p.i - q.i)[0] : null;
            const notable = at.filter((s, j) => j > 0 || clubWins(s).length || s.up || s.bdo === 1)
                .filter(s => clubWins(s).length || s.up || (s.runs || []).some(r => NATIONAL_TROPHIES.indexOf(r[0]) < 0 && r[2] === 'Runner-up') || (s.bdo && s.bdo <= 3) ||
                    s.awards.some(a => a.key !== 'ballon_dor') || s.pos === 2 || (best && s === best && best.goals >= (s0.goals || 0) + 5 && best.goals >= 10) || s.awards.some(a => a.key === 'ballon_dor'));
            let told = at.length ? at[0].i : spell.first;
            for (const s of notable) {
                const gap = s.i - told;
                if (gap >= 3 && known(at.filter(x => x.i > told && x.i < s.i), 'apps')) {
                    const middle = at.filter(x => x.i > told && x.i < s.i);
                    const avg = middle.reduce((sum, x) => sum + x.apps, 0) / Math.max(1, middle.length);
                    if (middle.length >= 2) lines.push([avg >= 25 ? pick('steady', ['He remained a first-team regular over the next ' + wikiWords(middle.length, 'season') + '.', 'The ' + wikiWords(middle.length, 'season') + ' that followed brought steady playing time but no silverware.'])
                        : avg < 15 ? 'He played less often over the next ' + wikiWords(middle.length, 'season') + '.' : 'Over the next ' + wikiWords(middle.length, 'season') + ' he was in and out of the side.']);
                }
                const when = s.i === told ? pick('same', ['In that first season', 'The same season']) : s.i === told + 1 ? pick('next', ['In the following season', 'The next season', 'A year later'])
                    : pick('later', ['In ' + season(s.i), wikiCap(wikiWords(s.i - told, 'season')) + ' later', 'During the ' + season(s.i) + ' season']);
                const clauses = [], own = [];
                const wins = clubWins(s).map(t => t.name);
                const runs = (s.runs || []).filter(r => NATIONAL_TROPHIES.indexOf(r[0]) < 0);
                const coach = s.mgr && !mentioned.has(s.mgr) && s.mgr !== s0.mgr && wins.length ? s.mgr : '';
                if (wins.length) {
                    const honour = firstHonour ? pick('firstHonour', [', his first major honour', ', the first trophy of his career', '']) : '';
                    firstHonour = false;
                    clauses.push(pick('won', [
                        'helped the club win ' + wikiTheList(wins) + honour,
                        'won ' + wikiTheList(wins) + honour,
                        'was part of the side that won ' + wikiTheList(wins) + honour
                    ]));
                } else if (s.pos === 2) clauses.push('helped the club to second place in ' + wikiThe(leagueOf(s) || 'league'));
                const above = s.tier > 1 ? leagueOf({ teamId: s.teamId, tier: s.tier - 1 }) : '';
                if (s.up) clauses.push(pick('up', ['won promotion' + (above ? ' to ' + wikiThe(above) : ''), 'helped the club go up a division']));
                for (const r of runs) {
                    if (r[2] === 'Runner-up') clauses.push('reached the final of the ' + r[1] + ', which ended in defeat');
                    else if (r[2] === 'Semi-finals' && /continental|club_world/.test(r[0])) clauses.push('reached the semi-finals of the ' + r[1]);
                }
                if (best && s === best && !c.keeper && best.goals >= 10) own.push(pick('bestGoals', ['scored a club-best ' + best.goals + ' goals in ' + best.apps + ' matches', 'had his most prolific season there with ' + best.goals + ' goals']));
                for (const a of s.awards) {
                    if (a.key === 'ballon_dor') own.push(pick('ballon', ['won ' + wikiThe(a.name), 'was awarded ' + wikiThe(a.name)]));
                    else own.push(pick('award', ['received ' + wikiThe(a.name), 'won ' + wikiThe(a.name)]));
                }
                if (s.bdo >= 2 && s.bdo <= 3 && !s.awards.some(a => a.key === 'ballon_dor')) own.push('finished ' + wikiOrdinal(s.bdo) + ' in the voting for the ' + TROPHY_NAMES.ballon_dor);
                if (!clauses.length && !own.length) continue;
                const opener = coach ? ['Under ', { a: coach, to: 'person:' + coach }, ', who had taken over as manager, he '] : [when + ', he '];
                if (coach) mentioned.add(coach);
                if (clauses.length) lines.push(opener.concat([wikiList(clauses) + '.']));
                if (own.length) lines.push(clauses.length ? [pick('own', ['He also ', 'On a personal level, he ', 'He ']) + wikiList(own) + '.'] : opener.concat([wikiList(own) + '.']));
                told = s.i;
            }
            // The spell in numbers, and how it ended
            const totals = record(at);
            const next = c.spells[k + 1];
            if (totals && at.length >= 3) {
                const score = wikiNumber(totals.score) + ' ' + (totals.score === 1 ? scoreWord[0] : scoreWord[1]);
                lines.push(pick('spellTotal', [
                    ['In all, he made ' + wikiNumber(totals.apps) + ' appearances for ', link, (c.keeper ? ' and kept ' : ' and scored ') + score + '.'],
                    ['His ' + wikiWords(at.length, 'season') + ' at the club brought ' + score + ' in ' + wikiNumber(totals.apps) + ' games.'],
                    next && !c.active && ['He left ', link, ' with ' + score + ' in ' + wikiNumber(totals.apps) + ' appearances.']
                ]));
            }
            if (!c.active && k === c.spells.length - 1 && endYear) {
                const end = season(lastIndex);
                const age = retireAge ? ', aged ' + retireAge : '';
                lines.push({
                    voluntary: pick('retire', [[name + ' announced his retirement at the end of the ' + end + ' season' + age + '.'], ['He chose to retire at the end of the ' + end + ' season' + age + '.']]),
                    no_offers: [pick('retire', ['No club offered him a new contract after the ' + end + ' season, and he retired' + age + '.', 'Without a new contract after the ' + end + ' season, he retired' + age + '.'])],
                    retirement_age: [name + ' retired at the end of the ' + end + ' season' + age + '.']
                }[c.entry.ended] || [name + ' retired at the end of the ' + end + ' season' + age + '.']);
            }
            // Loans: their own short sections
            const loans = spell.loans.map(loan => {
                const ls = loan.seasons[0];
                const length = loan.seasons.length === 1 ? 'for the ' + season(loan.first) + ' season' : 'for ' + wikiWords(loan.seasons.length, 'season') + ' from ' + (c.year0 + loan.first);
                const loanLeague = leagueOf(ls);
                const text = [pick('loan', [
                    () => [link, ' loaned him to ', club(loan.teamId, loan.club), (loanLeague ? ' of ' + wikiThe(loanLeague) : '') + ' ' + length + '.'],
                    () => ['He spent ' + (loan.seasons.length === 1 ? 'the ' + season(loan.first) + ' season' : wikiWords(loan.seasons.length, 'season')) + ' on loan at ', club(loan.teamId, loan.club), '.'],
                    () => [name + ' joined ', club(loan.teamId, loan.club), ' on loan ' + length + '.']
                ])];
                const r = record(loan.seasons);
                const wins = loan.seasons.flatMap(clubWins).map(t => t.name);
                if (r) text.push(['He made ' + wikiWords(r.apps, 'appearance') + (r.score ? (c.keeper ? ', keeping ' : ', scoring ') + wikiWords(r.score, scoreWord[0], scoreWord[1]) : '') + ' there' + (wins.length ? ', and won ' + wikiTheList(wins) + ' with the club' : '') + '.']);
                else if (wins.length) text.push(['He won ' + wikiTheList(wins) + ' while there.']);
                return { club: loan.club, paragraphs: [wikiPara(text)] };
            });
            // Long spells read better in paragraphs of four sentences or so
            const paragraphs = [];
            const size = lines.length > 5 ? Math.ceil(lines.length / Math.ceil(lines.length / 4)) : lines.length;
            for (let j = 0; j < lines.length; j += size) paragraphs.push(wikiPara(lines.slice(j, j + size)));
            return { paragraphs: paragraphs, loans: loans };
        });

        // ---- International career
        let international = null;
        if (c.caps > 0 && c.country) {
            const lines = [];
            const nationalRuns = c.seasons.flatMap(s => (s.runs || []).filter(r => NATIONAL_TROPHIES.indexOf(r[0]) >= 0).map(r => ({ s: s, r: r })));
            if (c.national.length) {
                const first = c.national[0], firstIndex = c.indexAt(first.from);
                lines.push(pick('callup', [
                    [name + ' made his debut for the ', { a: c.country + ' national team', to: 'nation:' + c.country }, (firstIndex !== null ? ' in ' + (c.year0 + firstIndex) : '') + ', at the age of ' + first.from + '.'],
                    [name + ' was first called up to the ', { a: c.country + ' national team', to: 'nation:' + c.country }, ' at ' + first.from + (firstIndex !== null ? ', during the ' + season(firstIndex) + ' season' : '') + '.']
                ]));
                const gaps = c.national.slice(1).map((p, j) => ({ p: p, gap: p.from - c.national[j].to - 1 })).filter(g => g.gap > 0);
                if (gaps.length === 1 || gaps.length === 2) {
                    gaps.forEach((g, j) => {
                        const at = c.indexAt(g.p.from);
                        const when = at !== null ? ' in ' + (c.year0 + at) : '';
                        const away = g.gap === 1 ? 'a year' : wikiWords(g.gap, 'year');
                        lines.push([j === 0 ? 'He was recalled' + when + ' after ' + away + ' out of the squad.' : 'Another recall followed' + when + ', after ' + away + ' away.']);
                    });
                } else if (gaps.length > 2) lines.push(['He was in and out of the squad over the following years, with ' + wikiWords(gaps.length, 'spell') + ' away from the side.']);
            } else {
                lines.push([name + ' played for ', nation(), ' at senior level.']);
            }
            c.nationWins.forEach((it, j) => lines.push(j === 0
                ? ['He was part of the ', nation(), ' side that won ' + wikiThe(it.name) + ' in ' + wikiList(it.years) + '.']
                : [pick('nationWin', ['He added ' + wikiThe(it.name) + ' in ' + wikiList(it.years) + '.', c.country + ' also won ' + wikiThe(it.name) + ' with him in ' + wikiList(it.years) + '.'])]));
            for (const { s, r } of nationalRuns.slice(0, 2)) {
                if (r[2] === 'Runner-up') lines.push(['At the ' + (c.year0 + s.i + 1) + ' ' + r[1] + ', ' + c.country + ' reached the final but lost.']);
                else if (r[2] === 'Semi-finals') lines.push([c.country + ' reached the semi-finals of the ' + (c.year0 + s.i + 1) + ' ' + r[1] + '.']);
            }
            const lastP = c.national[c.national.length - 1];
            const lastAt = lastP ? c.indexAt(lastP.to) : null;
            lines.push(pick('caps', [
                ['He finished his international career with ' + wikiCount(c.caps, 'cap') + ' and ' + wikiCount(c.ntGoals, 'goal') + (lastAt !== null && !c.active ? ', the last of them in ' + (c.year0 + lastAt + 1) : '') + '.'],
                ['In all, he won ' + wikiCount(c.caps, 'cap') + ' and scored ' + wikiCount(c.ntGoals, 'goal') + ' for ', nation(), '.']
            ]));
            international = [wikiPara(lines)];
        }

        // ---- Style of play, and legacy for the decorated
        const facts = careerFacts(c.entry);
        const style = [];
        const perGame = c.apps ? c.goals / c.apps : 0, setUp = c.apps && c.assists !== null ? c.assists / c.apps : 0;
        const ratio = (x) => x.toFixed(2);
        if (c.keeper) {
            const cs = wikiSum(c.seasons, 'cs');
            if (cs !== null && c.apps) style.push(['As a goalkeeper, he kept ' + wikiCount(cs, 'clean sheet') + ' in ' + wikiNumber(c.apps) + ' club matches' + (cs ? ', one in every ' + (c.apps / cs).toFixed(1) + ' games' : '') + '.']);
        } else if (c.apps) {
            const kind = { ST: perGame >= 0.6 ? 'prolific centre-forward' : 'centre-forward', LW: 'winger', RW: 'winger', CAM: 'attacking midfielder', CM: 'central midfielder',
                CDM: 'defensive midfielder', CB: 'centre-back', LB: 'full-back', RB: 'full-back', LM: 'wide midfielder', RM: 'wide midfielder' }[c.entry.position] || 'player';
            style.push(pick('style', [
                ['A ' + kind + ', he averaged ' + ratio(perGame) + ' goals' + (c.assists !== null ? ' and ' + ratio(setUp) + ' assists' : '') + ' per game across his club career.'],
                ['Over ' + wikiNumber(c.apps) + ' club matches as a ' + kind + ', he scored ' + wikiNumber(c.goals) + ' goals' + (c.assists !== null ? ' and set up ' + wikiNumber(c.assists) : '') + '.']
            ]));
            if (setUp >= 0.3 && ['CAM', 'LW', 'RW', 'LM', 'RM', 'ST', 'CM'].indexOf(c.entry.position) >= 0) style.push(['He created chances as readily as he took them, with ' + ratio(setUp) + ' assists a game.']);
            else if (perGame >= 0.8) style.push(['Few forwards of his time matched his rate of ' + ratio(perGame) + ' goals a game.']);
        }
        const peak = c.seasons.filter(s => s.ovr !== null && s.ovr !== undefined && Number(s.ovr) > 0);
        if (peak.length >= 3) {
            const top = Math.max(...peak.map(s => Number(s.ovr)));
            const ages = peak.filter(s => Number(s.ovr) >= top - 1).map(s => s.age).filter(a => a !== null);
            if (ages.length) {
                const from = Math.min(...ages), to = Math.max(...ages);
                const span = (a) => (a < 24 ? 'early twenties' : a < 27 ? 'mid-twenties' : a < 30 ? 'late twenties' : 'thirties');
                style.push([from >= 30 ? 'He was a late developer and played his best football in his thirties.' : facts.teenPeak >= 80 ? 'He was already rated among the best young players in the world as a teenager, and was at his peak in his ' + span(from) + '.'
                    : 'He was at his best ' + (from === to ? 'at ' + from : 'between the ages of ' + from + ' and ' + to) + '.']);
            }
        }
        if (retireAge >= 37 && !c.active) style.push(['His career lasted until the age of ' + retireAge + '.']);
        if (Number(c.entry.maxValue) >= 1e6) style.push(['At his peak, his market value was estimated at ' + wikiMoney(Number(c.entry.maxValue)) + '.']);
        let legacy = null;
        if (ballons.length || nominated.length >= 3 || trophyTotal >= 10 || facts.titleCountries >= 2) {
            const lines = [];
            if (ballons.length) lines.push(['His ' + wikiWords(ballons.length, TROPHY_NAMES.ballon_dor + ' win') + ' came in ' + wikiList(ballons.map(s => String(c.year0 + s.i + 1))) + '.']);
            if (nominated.length) lines.push(['He was nominated for the ' + TROPHY_NAMES.ballon_dor + ' in ' + wikiWords(nominated.length, 'season') +
                (podiums.length + ballons.length ? ', with ' + wikiWords(podiums.length + ballons.length, 'top-three finish', 'top-three finishes') : '') + '.']);
            if (facts.titleCountries >= 2) lines.push(['He won league titles in ' + wikiWords(facts.titleCountries, 'country', 'countries') + '.']);
            if (facts.clubCount === 1 && c.spells.length === 1 && c.seasons.length >= 8) lines.push(['He is one of the few players of his time to have spent his whole career at one club.']);
            if (lines.length) legacy = [wikiPara(lines)];
        }

        // ---- The lead: who he was, his career in brief, his international career
        const lead = [];
        const head = (c.demonym ? c.demonym + ' ' : '') + (c.active ? '' : 'former ') + 'professional footballer';
        const intro = [{ b: name }, c.birth ? ' (born ' + wikiDate(c.birth) + ')' : '', c.birth ? { ref: 'birth' } : '',
            ' is ' + wikiArticle1(head) + (!c.demonym && c.country ? ' from ' + c.country : '') + ' who ' + (c.active ? 'plays' : 'played') + ' as ' + wikiArticle1(c.pos[1]) +
            (c.active && c.seasons.length ? ' for ' : '.')];
        if (c.active && c.seasons.length) intro.push(club(c.seasons[lastIndex].teamId, c.seasons[lastIndex].club), '.');
        const first = [intro];
        if (ballons.length >= 3) first.push(['Widely regarded as one of the best players of his generation, he won the ' + TROPHY_NAMES.ballon_dor + ' ' + wikiTimes(ballons.length) + '.']);
        else if (ballons.length) first.push(['He won the ' + TROPHY_NAMES.ballon_dor + ' in ' + wikiList(ballons.map(s => String(c.year0 + s.i + 1))) + '.']);
        else if (podiums.length) first.push(['He finished in the top three of the ' + TROPHY_NAMES.ballon_dor + ' voting ' + wikiTimes(podiums.length) + '.']);
        if (boots.length) first.push(['He ' + (ballons.length ? 'also ' : '') + 'won the ' + boots[0].awards.find(a => a.key === 'golden_boot').name + ' in ' + wikiList(boots.map(s => season(s.i))) + '.']);
        lead.push(wikiPara(first));
        if (c.spells.length) {
            const whole = record(c.seasons);
            const totals = whole ? wikiCount(whole.score, scoreWord[0], scoreWord[1]) + ' in ' + wikiCount(whole.apps, 'appearance') : '';
            const main = c.spells.slice().sort((p, q) => q.seasons.length - p.seasons.length)[0];
            const mainWins = (c.honours.find(g => g.key === 'club:' + main.teamId) || { items: [] }).items.map(it => it.name).slice(0, 3);
            const ids = [...new Set(c.spells.map(s => s.teamId))];
            const lines = [];
            if (ids.length === 1) {
                lines.push([name + (c.active ? ' has spent his senior career so far at ' : ' spent his entire senior career at '), club(main.teamId, main.club),
                    (totals ? ', ' + (c.keeper ? 'keeping ' : 'scoring ') + totals : '') + (c.seasons.length > 1 ? ' over ' + wikiWords(c.seasons.length, 'season') : '') + '.']);
                if (!c.active && endYear) lines.push(['He retired in ' + endYear + (retireAge ? ', aged ' + retireAge : '') + '.']);
            } else {
                const firstSpell = c.spells[0];
                const tail = c.spells.filter(s => s.teamId !== firstSpell.teamId && s.teamId !== main.teamId);
                const tailIds = [...new Set(tail.map(s => s.teamId))];
                lines.push([name + ' began his career at ', club(firstSpell.teamId, firstSpell.club)].concat(main.teamId === firstSpell.teamId ? ['.']
                    : [pick('made', [' and made his name at ', ' before establishing himself at ']), club(main.teamId, main.club), mainWins.length ? ', where he won ' + wikiTheList(mainWins) + '.' : '.']));
                if (tailIds.length) {
                    // Three named at most, the rest counted ("Chelsea, Everton, Leeds and two other clubs")
                    const names = tailIds.slice(0, 3).map(id => club(id, tail.find(s => s.teamId === id).club));
                    if (tailIds.length > 3) names.push(wikiWords(tailIds.length - 3, 'other club'));
                    const listRuns = names.flatMap((r, j) => [j ? (j === names.length - 1 ? ' and ' : ', ') : '', r]);
                    lines.push(['He also played for '].concat(listRuns,
                        !c.active && endYear ? [' before retiring in ' + endYear + '.'] : ['.']));
                } else if (!c.active && endYear) lines.push(['He retired in ' + endYear + (retireAge ? ' at the age of ' + retireAge : '') + '.']);
                if (totals) lines.push([pick('leadTotal', ['Over his club career he ' + (c.keeper ? 'kept ' : 'scored ') + totals + '.', 'His club record reads ' + totals + '.'])]);
            }
            if (trophyTotal >= 3) lines.push(['He won ' + wikiNumber(trophyTotal) + ' trophies with club and country.']);
            lead.push(wikiPara(lines));
        }
        if (c.caps > 0 && c.country) {
            const firstAt = c.national.length ? c.indexAt(c.national[0].from) : null;
            const lastP = c.national[c.national.length - 1];
            const lastAt = lastP ? c.indexAt(lastP.to) : null;
            const years = firstAt !== null && lastAt !== null ? (c.active ? 'since ' + (c.year0 + firstAt) : 'from ' + (c.year0 + firstAt) + ' to ' + (c.year0 + lastAt + 1)) : '';
            const wins = c.nationWins.map(it => wikiThe(it.name) + ' in ' + wikiList(it.years));
            lead.push(wikiPara([[(years ? 'A full international ' + years + ', he ' : 'At international level, he ') + (c.active ? 'has won ' : 'won ') + wikiCount(c.caps, 'cap') + ' for ', nation(),
                ' and scored ' + wikiCount(c.ntGoals, 'goal') + (wins.length ? ', winning ' + wikiList(wins) : '') + '.']]));
        }
        return { lead: lead, spells: spellTexts, international: international, style: style.length ? [wikiPara(style)] : null, legacy: legacy };
    }
