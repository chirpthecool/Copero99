    // ========================================================================
    // A simulated season: league tables, cup runs, continental cups, champions
    // ========================================================================

    // Season results: where your club finished in every competition it played, and your country's tournaments.
    // The game only decides what you win; everything else is simulated here from the clubs' reputations, so it
    // always agrees with the game: a title the game gave you is a 1st place or a Winner, and without one your club
    // never finishes 1st or wins the final.

    // The game's own tables: call-up OVR by the country's international reputation, and the chance a country
    // qualifies for the World Cup by its continental reputation
    const CALLUP_OVR = [60, 70, 74, 78, 80, 83];
    const WC_QUALIFY = [0.05, 0.5, 0.8, 1, 1, 1, 1];
    // Every 4 years from these ages (the game's own schedule): continental title 17, Club World Cup 18, World Cup 19
    const tournamentAt = (age, first) => age >= first && (age - first) % 4 === 0;
    // Canadian MLS clubs don't play the US Open Cup (the game's own rule)
    const NO_CUP = { 'usa-us-open': ['cf-montreal', 'toronto-fc', 'vancouver-whitecaps'] };
    const CUP_ROUNDS = ['First round', 'Round of 64', 'Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];
    const CONTINENTAL_ROUNDS = {
        UEFA: ['League phase', 'Knockout play-offs', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'],
        other: ['Group stage', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final']
    };
    const CLUB_WORLD_ROUNDS = ['Group stage', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];
    const NATION_ROUNDS = {
        world_cup: ['Group stage', 'Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'],
        UEFA: ['Group stage', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'],
        CONMEBOL: ['Group stage', 'Quarter-final', 'Semi-final', 'Final'],
        CONCACAF: ['Group stage', 'Quarter-final', 'Semi-final', 'Final'],
        OFC: ['Group stage', 'Semi-final', 'Final']
    };
    // The rounds of a competition a club (`teamId`, playing in league `tier`) or its country (`confed`) plays
    function compRounds(key, teamId, tier, confed) {
        if (key === 'cup') return CUP_ROUNDS.slice(tier === 1 ? 1 : 0); // lower leagues start a round earlier
        if (key === 'club_world_cup') return CLUB_WORLD_ROUNDS;
        if (key === 'world_cup') return NATION_ROUNDS.world_cup;
        if (key === 'national_continental') return NATION_ROUNDS[confed] || NATION_ROUNDS.UEFA;
        const team = gameData.teams[teamId];
        return CONTINENTAL_ROUNDS[team && team.confed] || CONTINENTAL_ROUNDS.other;
    }
    // Chance to win a knockout round by strength (0-5)
    const ROUND_WIN = [0.3, 0.38, 0.46, 0.55, 0.63, 0.72];
    // Continental cups and the Club World Cup: the chance to get through a round = base + per ×
    // strength − stage × the round's number, so a big club nearly always gets past the early rounds and a small one seldom
    // does. Strength 5 in the last 16 ~85% and the quarter-finals ~70%, strength 3 46% / 27%,
    // strength 1 ~18% / ~6%
    const CONTINENTAL_ROUND = { base: 0.32, per: 0.13, stage: 0.06, min: 0.06, max: 0.95 };
    const roundOdds = (strength, stage) => clamp(CONTINENTAL_ROUND.base + CONTINENTAL_ROUND.per * strength - CONTINENTAL_ROUND.stage * stage, CONTINENTAL_ROUND.min, CONTINENTAL_ROUND.max);
    // A club's league and continental strength in a season: its reputations plus the game's own lift for an 85+ player (rr in the game)
    function clubStrength(teamId, ovr) {
        const [domestic, continental, international] = repOf(teamId);
        const intl = clamp(international, -1, 5);
        let d = 0, c = 0;
        if (ovr >= 90) {
            if (intl === 3) { d = 1; c = 1; } else if (intl === 2) { d = 2; c = 1; } else if (intl <= 1) { d = 2; c = 2; }
        } else if (ovr >= 85 && intl <= 3) {
            d = 1;
            c = intl <= 1 ? 1 : 0;
        }
        return [clamp(domestic + d, 0, 5), clamp(continental + c, 0, 5)];
    }
    /**
     * Every club's division in a country, season by season: the game file's divisions at the first season, then each
     * season's tables send clubs up and down by the country's rules (LEAGUE_RULES), your league's being the table the
     * Living world showed (so a club relegated there is in the division below next season). Your club plays where Copero
     * says that season: when that isn't where the tables sent it, it swaps places with the weakest club of the division it
     * went up to, or the strongest of the one it went down to. { tiers: id -> division, tables: drawn tables } per
     * season, worked out again when an earlier season's results change (going back).
     */
    let divisionMemo = { seed: '', at: {} };
    function divisionsAt(state, country, index) {
        const teams = gameData.teams;
        const i = Math.max(0, Number(index) || 0);
        const season = state.seasons[i];
        const own = season && teams[season.teamId] && teams[season.teamId].country === country ? season.teamId : null;
        const ownTier = own ? Number(season.competitionTier) || teams[own].tier : 0;
        const w = worldOf(state);
        if (!w) {
            const tiers = {};
            for (const id of Object.keys(teams)) if (teams[id].country === country) tiers[id] = teams[id].tier;
            return placeOwn({ tiers: tiers, tables: {} }, own, ownTier);
        }
        if (divisionMemo.seed !== w.seed) divisionMemo = { seed: w.seed, at: {} };
        const memo = divisionMemo.at[country] || (divisionMemo.at[country] = []);
        const parent = i > 0 ? divisionsAt(state, country, i - 1) : null;
        // (last season's results first: your league's table there decides who moved)
        if (i > 0 && i - 1 < state.seasons.length && w.results[i - 1] === undefined) w.results[i - 1] = seasonResult(state, i - 1) || false;
        const prev = i > 0 ? w.results[i - 1] : null;
        const known = memo[i];
        if (known && known.parent === parent && known.prev === prev && known.own === own && known.ownTier === ownTier) return known;
        const tiers = {};
        if (!parent) {
            for (const id of Object.keys(teams)) if (teams[id].country === country) tiers[id] = teams[id].tier;
        } else {
            Object.assign(tiers, parent.tiers);
            const levels = countryTiers(country);
            const rng = seeded(w.seed + ':moves:' + country + ':' + (i - 1));
            const mine = prev && prev.country === country ? prev : null;
            for (let t = 1; t < levels.length; t++) {
                const moves = divisionMoves(country, drawnTable(state, parent, i - 1, country, t), drawnTable(state, parent, i - 1, country, t + 1), rng, mine);
                for (const id of moves.down) tiers[id] = t + 1;
                for (const id of moves.up) tiers[id] = t;
            }
        }
        const entry = placeOwn({ tiers: tiers, tables: {}, parent: parent, prev: prev, own: own, ownTier: ownTier }, own, ownTier);
        memo[i] = entry;
        memo.length = i + 1;
        return entry;
    }
    // Your club where Copero has it (`ownTier`), swapping places with a club of that division
    function placeOwn(entry, own, ownTier) {
        const tiers = entry.tiers;
        if (!own || !(own in tiers) || tiers[own] === ownTier) return entry;
        const from = tiers[own];
        const pool = Object.keys(tiers).filter(id => tiers[id] === ownTier).sort((a, b) => (repOf(a)[0] - repOf(b)[0]) || (a < b ? -1 : 1));
        if (pool.length) tiers[ownTier < from ? pool[0] : pool[pool.length - 1]] = from;
        tiers[own] = ownTier;
        return entry;
    }
    /**
     * A division's table in season `index` (best first): your league's from the Living world's results, any other one
     * drawn from the clubs' names (the same every time it's asked for).
     */
    function drawnTable(state, entry, index, country, tier) {
        const w = worldOf(state);
        const result = w && w.results[index];
        const mine = result && result.country === country && result.comps.find(c => c.key === 'league' && Number(c.tier) === tier);
        if (mine && mine.table) return mine.table;
        if (entry.tables[tier]) return entry.tables[tier];
        const clubs = Object.keys(entry.tiers).filter(id => entry.tiers[id] === tier).sort();
        const table = clubs.length ? leagueTable(clubs, seeded(String(w ? w.seed : state.seed) + ':table:' + country + ':' + tier + ':' + index), clubs[0], repOf(clubs[0])[0] + clubEra(clubs[0], index), index,
            pastTables(state, country, tier, index)) : [];
        entry.tables[tier] = table;
        return table;
    }
    /**
     * Who goes up and down between a division (`upper`, best first) and the one below it: the bottom `down` go down, the
     * top `up` come up and play-off winners fill the places left (the higher places more often); with a relegation
     * play-off the club just above the drop meets one more from below. Your club (`mine`: last season's results, when they
     * were in this country) goes up or down exactly as the Living world showed it.
     */
    const RELEGATION_PLAYOFF_HOLD = 0.6;
    function divisionMoves(country, upper, lower, rng, mine) {
        const rule = leagueRule(country);
        const n = Math.min(rule.down, upper.length, lower.length);
        const none = { up: [], down: [] };
        if (!n) return none;
        const comp = mine && mine.comps.find(c => c.key === 'league');
        const own = comp ? mine.teamId : null;
        const ownUp = !!comp && comp.note === 'promoted';
        const ownDown = !!comp && comp.note === 'relegated';
        const up = lower.slice(0, Math.min(rule.up, n)).filter(id => id !== own || ownUp);
        const down = upper.slice(upper.length - n);
        const range = rule.playoff ? lower.slice(rule.playoff[0] - 1, rule.playoff[1]) : [];
        // A play-off winner: your club when it went up through them, never when it didn't
        const playoff = () => {
            const left = range.filter(id => up.indexOf(id) < 0 && (id !== own || ownUp));
            if (own && ownUp && left.indexOf(own) >= 0) return own;
            if (left.length) return left[Math.floor(Math.pow(rng(), 1.4) * left.length)];
            return lower.find(id => up.indexOf(id) < 0 && id !== own) || null;
        };
        while (up.length < n) {
            const id = playoff();
            if (!id) break;
            up.push(id);
        }
        if (rule.downPlayoff && upper.length > n + 1) {
            const stayer = upper[upper.length - n - 1];
            const challenger = playoff();
            const held = stayer === own ? !ownDown : challenger === own ? !ownUp : rng() < RELEGATION_PLAYOFF_HOLD;
            if (challenger && !held) {
                down.push(stayer);
                up.push(challenger);
            }
        }
        // Your club as the Living world showed it (when the tables above didn't already)
        if (own && lower.indexOf(own) >= 0 && ownUp && up.indexOf(own) < 0) {
            up.push(own);
            const keep = upper.slice().reverse().find(id => down.indexOf(id) < 0);
            if (keep) down.push(keep);
        }
        if (own && upper.indexOf(own) >= 0 && ownDown && down.indexOf(own) < 0) {
            down.push(own);
            const next = lower.find(id => up.indexOf(id) < 0);
            if (next) up.push(next);
        }
        if (own && upper.indexOf(own) >= 0 && !ownDown && down.indexOf(own) >= 0) {
            const swap = upper.slice().reverse().find(id => down.indexOf(id) < 0 && id !== own);
            down.splice(down.indexOf(own), 1, ...(swap ? [swap] : []));
        }
        return { up: up, down: down };
    }
    // The clubs of one division in season `index` (divisionsAt; the latest season when no index is given)
    function leagueClubs(state, country, tier, index) {
        const at = divisionsAt(state, country, index === undefined ? Math.max(0, state.seasons.length - 1) : index);
        return Object.keys(at.tiers).filter(id => at.tiers[id] === tier);
    }
    // Every club's division in season `index`, for a look across countries: id -> division (the game file's for a club
    // outside the club list's countries)
    function divisionOf(state, index) {
        const cache = {};
        return (id) => {
            const team = gameData.teams[id];
            if (!team) return 0;
            const at = cache[team.country] || (cache[team.country] = divisionsAt(state, team.country, index));
            return at.tiers[id] || team.tier;
        };
    }
    /**
     * A league table, best first. Each club plays at its league name (as the Living world moves it) and its era, weighted
     * `rep`, plus its real strength (`real` levels for every point from `mid`, so Inter is well above a promoted Juve
     * Stabia though Copero names both 0 at home), plus last season's place (`carry` levels from top to bottom; promoted
     * clubs start `promoted` of the way down), less a tiring dynasty, plus luck. `own` plays with `ownStrength` (on the
     * name's scale, like the others' name and era). `past`: { prev, run } from pastTables
     */
    const TABLE_MIX = { rep: 0.35, real: 0.25, mid: 76, carry: 1.0, promoted: 0.8 };
    function leagueTable(clubs, rng, own, ownStrength, index, past) {
        const list = clubs.indexOf(own) >= 0 ? clubs : clubs.concat(own);
        const prev = (past && past.prev) || [];
        const tired = (id) => (past ? DYNASTY.tire * Math.max(0, past.run(id) - 1) : 0);
        const carry = (id) => {
            if (prev.length < 2) return 0;
            const at = prev.indexOf(id);
            return TABLE_MIX.carry * (0.5 - (at < 0 ? TABLE_MIX.promoted : at / (prev.length - 1)));
        };
        return list.map(id => [id, TABLE_MIX.rep * (id === own ? ownStrength : repOf(id)[0] + clubEra(id, index)) + (realStrength(id) - TABLE_MIX.mid) * TABLE_MIX.real
            + carry(id) - tired(id) + (rng() + rng() + rng() - 1.5) * 1.6])
            .sort((a, b) => b[1] - a[1]).map(([id]) => id);
    }
    // A club that has won the league a few seasons running tires (a squad that has won it all, rivals that catch up):
    // `tire` levels less in the table for every title in a row after the first (`look` seasons back at most)
    const DYNASTY = { tire: 0.5, look: 6 };
    // A division's table of season `index`: your league's from the Living world's results (worked out first when they
    // aren't yet), any other one drawn; the first season's top flight comes from the real 2025-26 table
    function seasonTable(state, country, tier, index) {
        if (index < 0) return tier === 1 ? lastTable(state, 0, country) : [];
        const w = worldOf(state);
        if (w && w.results[index] === undefined && state.seasons[index] && (gameData.teams[state.seasons[index].teamId] || {}).country === country) {
            w.results[index] = seasonResult(state, index) || false;
        }
        return drawnTable(state, divisionsAt(state, country, index), index, country, tier);
    }
    // What a division's season `index` starts from: last season's table (`prev`) and each club's league titles in a row
    // before it (`run`)
    function pastTables(state, country, tier, index) {
        const prev = seasonTable(state, country, tier, index - 1);
        const runs = new Map();
        const run = (id) => {
            if (!runs.has(id)) {
                let n = 0;
                for (let i = index - 1; i >= 0 && n < DYNASTY.look; i--) {
                    const table = i === index - 1 ? prev : seasonTable(state, country, tier, i);
                    if (table[0] !== id) break;
                    n++;
                }
                runs.set(id, n);
            }
            return runs.get(id);
        };
        return { prev, run };
    }
    // Eras: every club (and country) has spells of a few seasons when it is much better or worse than its name says.
    // Each one lasts 4 seasons, starting at a different season per club, so the favourites change through a career
    // A giant's (its name at home 4+) bad spells are half as deep: Barcelona doesn't finish 7th the way Liverpool can
    const ERAS = [[-1.5, 0.12], [-0.75, 0.18], [0, 0.4], [0.75, 0.2], [1.5, 0.1]];
    const GIANT_DIP = 0.5;
    // A club's era in each 4-season block never changes in a career, so each is rolled once (the market and the tables ask
    // for every club many times a pass); whether it's a giant is looked at each time, as reputations move
    let eraMemo = { seed: null, starts: new Map(), lifts: new Map() };
    function clubEra(id, index) {
        if (eraMemo.seed !== world.seed) eraMemo = { seed: world.seed, starts: new Map(), lifts: new Map() };
        let start = eraMemo.starts.get(id);
        if (start === undefined) eraMemo.starts.set(id, start = hashText(world.seed + id) % 4);
        const block = Math.floor((Number(index) + start) / 4);
        const key = id + ':' + block;
        let lift = eraMemo.lifts.get(key);
        if (lift === undefined) {
            let roll = seeded(world.seed + ':era:' + id + ':' + block)();
            lift = (ERAS.find(([, chance]) => (roll -= chance) < 0) || [0])[0];
            eraMemo.lifts.set(key, lift);
        }
        return lift < 0 && gameData.teams[id] && repOf(id)[0] >= 4 ? lift * GIANT_DIP : lift;
    }
    // Now and then your club has a season far above its name (a surprise: a new coach, a team that clicks), its own seeded
    // numbers: `chance` a season, `lift` reputation levels for its league table. With its era it can finish high enough for
    // a continental cup next season, even when you aren't the reason
    const SURPRISE = { chance: 0.1, lift: 2.5 };
    const surpriseSeason = (id, index) => seeded(world.seed + ':surprise:' + id + ':' + index)() < SURPRISE.chance;
    // A season's form on top of the era: up to about ±1 reputation level
    // (its own seeded numbers, the same all career: rolled once per club and season)
    let formMemo = { seed: null, rolls: new Map() };
    function clubForm(id, index) {
        if (formMemo.seed !== world.seed) formMemo = { seed: world.seed, rolls: new Map() };
        const key = id + ':' + index;
        let form = formMemo.rolls.get(key);
        if (form === undefined) {
            const rng = seeded(world.seed + ':form:' + id + ':' + index);
            formMemo.rolls.set(key, form = (rng() + rng() + rng() - 1.5) * 1.2);
        }
        return form;
    }
    /**
     * How far a club gets in a knockout competition (index of the round it
     * went out in; rounds.length = it won). `won` is what the game decided:
     * true wins it, false goes out somewhere (luck and strength decide where),
     * null means the game had no say (a country playing without you).
     */
    function knockout(rng, rounds, strength, won, continental) {
        if (won) return rounds.length;
        const p = ROUND_WIN[clamp(Math.round(Number(strength) || 0), 0, 5)];
        const odds = (stage) => (continental ? roundOdds(Number(strength) || 0, stage) : p);
        for (let tries = 0; tries < 50; tries++) {
            let stage = 0;
            while (stage < rounds.length && rng() < odds(stage)) stage++;
            if (stage < rounds.length || won === null) return stage;
        }
        return rounds.length - 1;
    }
    // A knockout result in words with its level: 3 won, 2 runner-up, 1 last eight / last four, 0 earlier
    function roundResult(rounds, stage) {
        if (stage >= rounds.length) return { res: 'Winner', lv: 3 };
        if (rounds[stage] === 'Final') return { res: 'Runner-up', lv: 2 };
        return { res: rounds[stage], lv: stage >= rounds.length - 3 ? 1 : 0 };
    }
    // Each top league's last finished real season (2025-26, or 2025 where a season is a calendar year), best first, from
    // Wikipedia: the first season's continental places come from it. Clubs not in it (promoted) come after, by name
    const REAL_TABLES =
@include data/real-tables.json
    ;
    // Europe's third cup, which Copero doesn't have: the script plays it and gives its trophy (OWN_TROPHIES)
    const CONTINENTAL_CUPS = ['continental_primary', 'continental_secondary', 'continental_tertiary'];
    const BIG_CUP = 'continental_primary', SECOND_CUP = 'continental_secondary', THIRD_CUP = 'continental_tertiary';
    /**
     * Each country's continental places, as in real life (UEFA's 2024-27 access list by its ranking, CONMEBOL's and the
     * other confederations' slots), counted down last season's table: `p` places in the big cup, then `s` in the second
     * and `t` in Europe's third; the domestic cup's winner gets a place in `cup` (when it already had one, that place goes
     * down the table). Russia's clubs are banned. A country not listed: its champion in the big cup.
     */
    const CONTINENTAL_PLACES = {
        ENG: { p: 4, s: 1, t: 1, cup: SECOND_CUP }, ESP: { p: 4, s: 1, t: 1, cup: SECOND_CUP }, ITA: { p: 4, s: 1, t: 1, cup: SECOND_CUP }, GER: { p: 4, s: 1, t: 1, cup: SECOND_CUP },
        FRA: { p: 4, s: 1, t: 1, cup: SECOND_CUP }, NED: { p: 3, s: 1, t: 1, cup: SECOND_CUP }, POR: { p: 3, s: 1, t: 1, cup: SECOND_CUP },
        BEL: { p: 2, s: 1, t: 1, cup: SECOND_CUP }, TUR: { p: 2, s: 1, t: 1, cup: SECOND_CUP }, CZE: { p: 2, s: 1, t: 1, cup: SECOND_CUP }, GRE: { p: 2, s: 1, t: 1, cup: SECOND_CUP },
        SCO: { p: 2, s: 1, t: 1, cup: SECOND_CUP }, AUT: { p: 2, s: 1, t: 1, cup: SECOND_CUP }, SUI: { p: 2, s: 1, t: 1, cup: SECOND_CUP },
        DEN: { p: 1, s: 1, t: 1, cup: SECOND_CUP }, NOR: { p: 1, s: 1, t: 1, cup: THIRD_CUP }, POL: { p: 1, s: 1, t: 1, cup: THIRD_CUP }, UKR: { p: 1, s: 1, t: 1, cup: THIRD_CUP },
        SRB: { p: 1, s: 1, t: 1, cup: THIRD_CUP }, CRO: { p: 1, s: 1, t: 1, cup: THIRD_CUP }, ROU: { p: 1, t: 2, cup: THIRD_CUP }, SWE: { p: 1, t: 2, cup: THIRD_CUP },
        MKD: { p: 1, t: 2, cup: THIRD_CUP }, RUS: {},
        BRA: { p: 6, s: 6, cup: BIG_CUP }, ARG: { p: 5, s: 6, cup: BIG_CUP }, CHI: { p: 3, s: 4, cup: BIG_CUP }, COL: { p: 3, s: 4, cup: BIG_CUP },
        ECU: { p: 3, s: 4, cup: BIG_CUP }, PAR: { p: 3, s: 4, cup: BIG_CUP }, PER: { p: 3, s: 4, cup: BIG_CUP }, URU: { p: 3, s: 4, cup: BIG_CUP },
        VEN: { p: 3, s: 4, cup: BIG_CUP }, BOL: { p: 3, s: 4, cup: BIG_CUP },
        MEX: { p: 6 }, USA: { p: 8, cup: BIG_CUP }, CRC: { p: 2 }, HON: { p: 2 }, GUA: { p: 2 }, PAN: { p: 1 }, SLV: { p: 1 }, NCA: { p: 1 }, DOM: { p: 1 },
        JPN: { p: 3, s: 1, cup: SECOND_CUP }, KOR: { p: 3, s: 1, cup: SECOND_CUP }, KSA: { p: 3, s: 1, cup: SECOND_CUP }, IRN: { p: 2, s: 1, cup: SECOND_CUP },
        CHN: { p: 2, s: 1, cup: SECOND_CUP }, AUS: { p: 1, s: 1, cup: SECOND_CUP }, IDN: { s: 1, cup: SECOND_CUP },
        EGY: { p: 2, s: 1, cup: SECOND_CUP }, MAR: { p: 2, s: 1, cup: SECOND_CUP }, RSA: { p: 2, s: 1, cup: SECOND_CUP }, NGA: { p: 2, s: 1, cup: SECOND_CUP },
        NZL: { p: 2 }
    };
    // The table's last place for each continental cup, for colouring a table (a cup winner's place left out)
    function placeZones(country, confed) {
        const places = CONTINENTAL_PLACES[country] || { p: 1 };
        const cups = confedCups(confed);
        const p = places.p || 0, s = p + (cups.indexOf(SECOND_CUP) >= 0 ? places.s || 0 : 0);
        return [p, s, s + (cups.indexOf(THIRD_CUP) >= 0 ? places.t || 0 : 0)];
    }
    // The cups a confederation has (Europe's third one is the script's)
    const confedCups = (confed) => CONTINENTAL_CUPS.filter(key => (key === THIRD_CUP ? confed === 'UEFA' : !!(gameData.continental[confed] || {})[key]));
    // A country's top league as it finished the season before `index`: the real table before the first season, your
    // league's table when you played in it, otherwise one worked out by the clubs' names (the same every time)
    function lastTable(state, index, country) {
        if (index <= 0) {
            const clubs = leagueClubs(state, country, 1, 0);
            const real = (REAL_TABLES[country] || []).filter(id => clubs.indexOf(id) >= 0);
            return real.concat(clubs.filter(id => real.indexOf(id) < 0).sort((a, b) => repOf(b)[0] - repOf(a)[0]));
        }
        return drawnTable(state, divisionsAt(state, country, index - 1), index - 1, country, 1);
    }
    // Who won a country's cup the season before `index` (none known before the first season)
    function lastCupWinner(state, index, country) {
        if (index <= 0) return null;
        const prev = world.results[index - 1];
        const cup = prev && prev.country === country && prev.comps.find(comp => comp.key === 'cup');
        if (cup && cup.champ) return cup.champ;
        const clubs = leagueClubs(state, country, 1, index - 1);
        return clubs.length ? pickByStrength(seeded(world.seed + ':cup-winner:' + country + ':' + (index - 1)), clubs, id => repOf(id)[0], 3, index - 1) : null;
    }
    // The clubs in a confederation's cups in a season: Map id -> cup. Each country's places down its table, then last
    // season's winners (the big cup's and the second one's play the big cup, the third one's the second), unless their
    // table already gave them a bigger cup
    let qualifyMemo = { seed: '', at: {} };
    function qualifiers(state, index, confed) {
        if (qualifyMemo.seed !== world.seed) qualifyMemo = { seed: world.seed, at: {} };
        // (last season's results first: its table, its cup winner and its continental winners decide)
        if (index > 0 && world.results[index - 1] === undefined) world.results[index - 1] = seasonResult(state, index - 1) || false;
        const prev = index > 0 ? world.results[index - 1] : null;
        const memoKey = index + ':' + confed;
        const known = qualifyMemo.at[memoKey];
        if (known && known.prev === prev) return known.out;
        const cups = confedCups(confed);
        const has = (key) => cups.indexOf(key) >= 0;
        const out = new Map();
        const countries = [...new Set(Object.values(gameData.teams).filter(t => t.tier === 1 && t.confed === confed).map(t => t.country))];
        for (const country of countries) {
            const places = CONTINENTAL_PLACES[country] || { p: 1 };
            const table = lastTable(state, index, country);
            let pos = 0;
            const fill = (key, n) => {
                for (let k = 0; k < n; k++) {
                    while (pos < table.length && out.has(table[pos])) pos++;
                    if (pos < table.length && has(key)) out.set(table[pos], key);
                    pos++;
                }
            };
            fill(BIG_CUP, places.p || 0);
            const winner = places.cup && has(places.cup) ? lastCupWinner(state, index, country) : null;
            const cupPlace = !!winner && !out.has(winner) && table.indexOf(winner) >= 0;
            if (cupPlace) out.set(winner, places.cup);
            fill(SECOND_CUP, (places.s || 0) + (places.cup === SECOND_CUP && !cupPlace ? 1 : 0));
            fill(THIRD_CUP, (places.t || 0) + (places.cup === THIRD_CUP && !cupPlace ? 1 : 0));
        }
        if (prev && gameData.teams[prev.teamId] && gameData.teams[prev.teamId].confed === confed) {
            for (const comp of prev.comps) {
                const to = comp.key === BIG_CUP || comp.key === SECOND_CUP ? BIG_CUP : comp.key === THIRD_CUP ? SECOND_CUP : null;
                const had = out.get(comp.champ);
                if (to && comp.champ && gameData.teams[comp.champ] && (!had || CONTINENTAL_CUPS.indexOf(to) < CONTINENTAL_CUPS.indexOf(had))) out.set(comp.champ, to);
            }
        }
        qualifyMemo.at[memoKey] = { prev, out };
        return out;
    }
    /**
     * Which continental cup a club plays (null: none): last season's
     * champions and continental winners play the big one (the game's own rule:
     * they can't win the second one), a third cup's winner at least the second;
     * otherwise its place (qualifiers).
     */
    function continentalEntry(state, index, own, team) {
        const before = state.seasons[index - 1];
        if (before && before.teamId === own) {
            const won = Array.isArray(before.trophies) ? before.trophies : [];
            if ((Number(before.competitionTier) || 1) !== 1) return null; // just promoted
            if (won.indexOf('league') >= 0 || won.indexOf(BIG_CUP) >= 0 || won.indexOf(SECOND_CUP) >= 0) return BIG_CUP;
        }
        const place = qualifiers(state, index, team.confed).get(own) || null;
        // (a Conference League winner's Europa League place only upgrades what the table gave)
        const thirdWon = before && before.teamId === own && ownTrophies(before).indexOf(THIRD_CUP) >= 0;
        return thirdWon && place !== BIG_CUP ? SECOND_CUP : place;
    }
    /**
     * One season's results for the club you played for and your country:
     * { age, teamId, tier, country, comps: [...], nation: [...] }. Worked out
     * once, when the season is first on screen, and kept with the career.
     */
    function seasonResult(state, index) {
        const season = state.seasons[index];
        const own = season && season.teamId;
        const team = own && gameData.teams[own];
        if (!team) return null;
        const trophies = Array.isArray(season.trophies) ? season.trophies : [];
        // (a suspended season's club trophies went to the club without you, banTrophies)
        const won = (key) => trophies.indexOf(key) >= 0 || ownTrophies(season).indexOf(key) >= 0 || (Array.isArray(season.c99Banned) && season.c99Banned.indexOf(key) >= 0);
        // A final Copero's event lost (the decisive penalty missed, the trophy missed at the peak): that stretch's first
        // season reached it and lost it (2nd in a league)
        const lost = (key) => !won(key) && eventLost(state, season, key);
        const finalLost = (key, stage, rounds) => (lost(key) ? rounds.length - 1 : stage);
        const rng = seeded(world.seed + ':results:' + index);
        const tier = Number(season.competitionTier) || team.tier;
        const ovr = Number(season.overall) || 0;
        // Talisman: the club played a level stronger while you carried it (decisionClick); its coach a level up or down the
        // same way (c99Coach), and a superteam (the 6th level) a level past Copero's top
        const lifted = Array.isArray(season.c99Carry) ? season.c99Carry : [0, 0];
        const coached = Array.isArray(season.c99Coach) ? season.c99Coach : [0, 0];
        const elite = superteam(state, own);
        const [domestic, continental] = clubStrength(own, ovr).map((n, i) => clamp(n + lifted[i] + coached[i], 0, 5) + (elite[i] ? 1 : 0));
        // Copero's club priority choice for this stretch: the competition the club put first goes better (Copero doubles its
        // odds) and the other one worse (Copero halves them)
        const focus = { prioritize_league: 'league', prioritize_continental: 'continental_primary' }[stretchChoice(state, season, 'club_priority')];
        // Staying through Copero's club crisis: it cuts every trophy chance to a tenth for the stretch, so the club plays far
        // below its name everywhere
        const crisis = stretchChoice(state, season, 'club_crisis') === 'stay_and_fight';
        // (PRIORITY_LIFT levels either way, on either continental cup the club plays)
        const area = (key) => (key === 'league' ? 'league' : CONTINENTAL_CUPS.indexOf(key) >= 0 ? 'continental_primary' : null);
        const lift = (key) => (crisis ? -CRISIS_DROP : 0) + (!focus || !area(key) ? 0 : area(key) === focus ? PRIORITY_LIFT : -PRIORITY_LIFT);
        const comps = [];

        // League: a table from the reputations; the game decides the title (in a lower league the title is promotion) and relegation.
        // Your club has eras like every other club, and now and then a surprise season
        const surprise = surpriseSeason(own, index);
        const table = leagueTable(leagueClubs(state, team.country, tier, index), rng, own, domestic + lift('league') + clubEra(own, index) + (surprise ? SURPRISE.lift : 0), index,
            pastTables(state, team.country, tier, index));
        const place = (at) => {
            table.splice(table.indexOf(own), 1);
            table.splice(at, 0, own);
        };
        // Promotion the real way (realPromotion; Copero's own, and Vanilla's, is the title); a club that stayed down never
        // finishes in the automatic places, and the bottom places are the league's own (LEAGUE_RULES)
        const rule = leagueRule(team.country);
        const above = tier > 1 && !!gameData.leagues[team.country + ':' + (tier - 1)];
        const below = !!gameData.leagues[team.country + ':' + (tier + 1)];
        const up = season.c99Up || (tier > 1 && won('league') ? { how: 'champion', pos: 1 } : null);
        const size = table.length;
        if (up) place(Math.min(up.pos, size) - 1);
        else if (won('league')) place(0);
        else if (table[0] === own || (lost('league') && !season.relegated)) place(1);
        if (!up && above && !season.relegated && table.indexOf(own) < rule.up && size > rule.up + 2) place(rule.up);
        const bottom = rule.down + (rule.downPlayoff ? 1 : 0);
        if (season.relegated) {
            if (table.indexOf(own) < size - bottom) place(size - 1 - Math.floor(rng() * bottom));
        } else if (size > 6 && below && table.indexOf(own) >= size - rule.down) {
            place(size - rule.down - 1);
        }
        const pos = table.indexOf(own) + 1;
        const playoffs = above && rule.playoff && pos >= rule.playoff[0] && pos <= rule.playoff[1];
        comps.push({ key: 'league', tier: tier, up: up ? up.how : playoffs && !season.relegated ? 'missed' : '', table: table, pos: table.indexOf(own) + 1, focus: focus === 'league', rested: !!focus && focus !== 'league', crisis: crisis, carried: !!season.c99Carry, coached: Math.sign(coached[0]), elite: elite[0], surprise: surprise && table.indexOf(own) < 4,
            note: season.relegated ? 'relegated' : up ? 'promoted' : '' });

        // Domestic cup
        if (team.cupId && gameData.cups[team.cupId] && (NO_CUP[team.cupId] || []).indexOf(own) < 0) {
            const rounds = compRounds('cup', own, tier);
            comps.push({ key: 'cup', crisis: crisis, ...roundResult(rounds, finalLost('cup', knockout(rng, rounds, domestic + lift('cup'), won('cup')), rounds)) });
        }

        // Continental cups and the Club World Cup: top-league clubs only, as in the game
        const cn = gameData.continental[team.confed] || {};
        if (tier === 1 && cn.continental_primary) {
            const entry = won('continental_primary') || lost('continental_primary') ? 'continental_primary'
                : won('continental_secondary') || lost('continental_secondary') ? 'continental_secondary'
                    : won(THIRD_CUP) ? THIRD_CUP : continentalEntry(state, index, own, team);
            // Every continental cup of the confederation, with its winner: the one you played, the others (`aside` when you
            // played one of them)
            const cups = CONTINENTAL_CUPS.filter(key => key === entry || key === BIG_CUP || (key === SECOND_CUP && cn.continental_secondary) || (key === THIRD_CUP && team.confed === 'UEFA'));
            for (const key of cups) {
                if (key !== entry) {
                    comps.push({ key: key, res: 'Didn’t qualify', lv: -1, aside: !!entry });
                    continue;
                }
                const rounds = compRounds(entry, own, tier);
                // Copero never gives Europe's third cup: its final is played here (Boost and Sandbox; a Vanilla career never wins
                // it), against a weaker field than the other two
                const third = entry === THIRD_CUP;
                const decided = third && !won(entry) ? (currentMode() ? null : false) : won(entry);
                comps.push({ key: entry, focus: area(entry) === focus, rested: !!focus && area(entry) !== focus, crisis: crisis, ...roundResult(rounds, finalLost(entry, knockout(rng, rounds, continental + lift(entry) + (third ? 1 : 0), decided, true), rounds)) });
            }
        }
        if (tier === 1 && tournamentAt(Number(season.age), 18)) {
            // The clubs that qualified play (cwcField: the continental champions of the last 4 seasons, then a ranking)
            if (won('club_world_cup') || lost('club_world_cup') || cwcField(state, index).has(own)) {
                const rounds = compRounds('club_world_cup', own, tier);
                comps.push({ key: 'club_world_cup', crisis: crisis, ...roundResult(rounds, finalLost('club_world_cup', knockout(rng, rounds, continental + lift('club_world_cup'), won('club_world_cup'), true), rounds)) });
            } else {
                comps.push({ key: 'club_world_cup', res: 'Didn’t qualify', lv: -1 });
            }
        }

        // Your country's tournament that season (the game only gives the trophy to players it called up)
        const nation = [];
        const nat = state.player.nationality || {};
        // Club-national team conflict: choosing your club keeps you out of that stretch's tournament
        const period = PERIOD_SEASONS[state.mode] || 2;
        const kept = (Array.isArray(state.log) ? state.log : []).some(entry => entry && entry.type === 'career_event_selected' && entry.payload &&
            entry.payload.eventKey === 'club_national_team_conflict' && entry.payload.optionKey === 'comply' && entry.age <= season.age && season.age < entry.age + period);
        if (!season.nationality_fifa_code || season.nationality_fifa_code === nat.fifa_code) {
            for (const [key, first] of [['national_continental', 17], ['world_cup', 19]]) {
                if (!tournamentAt(Number(season.age), first)) continue;
                const known = world.tournaments[nat.fifa_code + ':' + season.age + ':' + key] ?? world.tournaments[season.age + ':' + key];
                const qualified = key === 'national_continental' || won(key) ||
                    (known !== undefined ? known : rng() < WC_QUALIFY[clamp(Number(nat.continental_reputation) || 0, 0, 6)]);
                if (!qualified) {
                    nation.push({ key: key, res: 'Didn’t qualify', lv: -1, confed: nat.confederation });
                    continue;
                }
                const need = CALLUP_OVR[clamp(Number(nat.international_reputation) || 0, 0, 5)];
                const called = won(key) || lost(key) || (!season.suspended && !kept && ovr >= need);
                const rounds = compRounds(key, own, tier, nat.confederation);
                const strength = key === 'world_cup' ? nat.fifa_reputation : nat.continental_reputation;
                nation.push({ key: key, called: called, need: need, suspended: !!season.suspended, kept: kept && !called, confed: nat.confederation,
                    ...roundResult(rounds, finalLost(key, knockout(rng, rounds, strength, called ? won(key) : null), rounds)) });
            }
        }
        addChampions(index, own, team, comps, nation, nat, state);
        // (rep, nrep: the club's and the country's reputations that season, for looking back)
        return { age: season.age, teamId: own, tier: tier, country: team.country, comps: comps, nation: nation, code: nat.fifa_code,
            bdo: ballonDorResult(state, index, comps, nation), rep: levelOf(own), nrep: Number(nat.international_reputation) || 0 };
    }
    // Seasons per decision in Copero's three modes
    const PERIOD_SEASONS = { long: 1, normal: 2, express: 3 };
    // How many levels a club in crisis plays below its name in the Living world's results
    const CRISIS_DROP = 2;
    // How many levels better the competition a club put first goes (Copero's club priority), and worse the other one
    const PRIORITY_LIFT = 1.5;
    // The option chosen at one of Copero's career events for the stretch a season belongs to (null: none that stretch)
    function stretchChoice(state, season, eventKey) {
        const period = PERIOD_SEASONS[state.mode] || 2;
        const entry = (Array.isArray(state.log) ? state.log : []).find(e => e && e.type === 'career_event_selected' && e.payload &&
            e.payload.eventKey === eventKey && e.age <= season.age && season.age < e.age + period);
        return entry ? entry.payload.optionKey : null;
    }
    // Chance that a competition goes to a fairy tale: a winner from just below the usual contenders
    const FAIRY_TALE = 0.05;
    /**
     * A winner: the contenders are the clubs (or countries) whose name is
     * within `band` of the best; each one's chance grows 3× per level of name
     * plus its era and form this season, so favourites rise and fall through a
     * career. Sometimes it's a fairy tale from the 2 levels below. Simulated
     * on the real lists (300 careers): the Champions League goes to Real Madrid
     * about 1 time in 4 on average, about 9 different clubs win it per career.
     */
    function pickByStrength(rng, list, strength, band, index) {
        // (each club's strength once: it's looked at three times below)
        const strengths = new Map(list.map(id => [id, strength(id)]));
        const strengthOf = (id) => strengths.get(id);
        const best = Math.max(...list.map(strengthOf));
        const fairyTale = rng() < FAIRY_TALE;
        let field = list.filter(id => (fairyTale ? strengthOf(id) < best - band && strengthOf(id) >= best - band - 2 : strengthOf(id) >= best - band));
        if (!field.length) field = list.filter(id => strengthOf(id) >= best - band);
        const weights = field.map(id => Math.pow(3, strengthOf(id) + clubEra(id, index) + clubForm(id, index)));
        let roll = rng() * weights.reduce((sum, w) => sum + w, 0);
        for (let i = 0; i < field.length; i++) {
            if ((roll -= weights[i]) < 0) return field[i];
        }
        return field[field.length - 1] || null;
    }
    // The Club World Cup favours European clubs, then South American ones (as the game's own odds do)
    const CLUB_WORLD_EDGE = { UEFA: 1, CONMEBOL: 0 };
    /**
     * Who won each cup and tournament (`champ`): your club or country when the
     * game gave you the trophy (or your country won without you), otherwise
     * another one picked by reputation, never yours. Its own random numbers,
     * so the rounds reached stay as they were.
     */
    function addChampions(index, own, team, comps, nation, nat, state) {
        const rng = seeded(world.seed + ':champions:' + index);
        const tierOf = state ? divisionOf(state, index) : (id) => gameData.teams[id].tier;
        const topClubs = (fits) => Object.keys(gameData.teams).filter(id => id !== own && tierOf(id) === 1 && fits(gameData.teams[id]));
        for (const comp of comps) {
            if (comp.key === 'league') continue;
            if (comp.res === 'Winner') {
                comp.champ = own;
                continue;
            }
            let list, strength;
            if (comp.key === 'cup') {
                // Every club of the country plays its cup; lower leagues rarely win it
                list = Object.keys(gameData.teams).filter(id => id !== own && gameData.teams[id].cupId === team.cupId && (NO_CUP[team.cupId] || []).indexOf(id) < 0);
                strength = (id) => repOf(id)[0] - (tierOf(id) - 1) * 1.5;
            } else if (comp.key === 'club_world_cup') {
                // Only the clubs that qualified
                const field = state ? cwcField(state, index) : null;
                list = topClubs(() => true).filter(id => !field || !field.size || field.has(id));
                strength = (id) => repOf(id)[1] + (CLUB_WORLD_EDGE[gameData.teams[id].confed] !== undefined ? CLUB_WORLD_EDGE[gameData.teams[id].confed] : -1);
            } else {
                // Continental cups (also when your club didn't qualify): only the clubs that qualified for that cup
                const entered = state ? [...qualifiers(state, index, team.confed)].filter(([id, key]) => key === comp.key && id !== own).map(([id]) => id) : [];
                list = entered.length ? entered : topClubs(t => t.confed === team.confed);
                strength = (id) => repOf(id)[1];
            }
            // Cups have more upsets than the continental competitions
            comp.champ = list.length ? pickByStrength(rng, list, strength, comp.key === 'cup' ? 3 : 2, index) : null;
        }
        for (const item of nation) {
            if (item.res === 'Winner') {
                item.champ = nat.fifa_code;
                continue;
            }
            const worldCup = item.key === 'world_cup';
            const list = Object.keys(gameData.countries).filter(code => code !== nat.fifa_code && (worldCup || gameData.countries[code].confed === nat.confederation));
            item.champ = list.length ? pickByStrength(rng, list, code => (worldCup ? gameData.countries[code].fifa : gameData.countries[code].cont), 2, index) : null;
        }
    }

