// 1.2.0's real seasons, title odds, market value and fees (studies S2-S4, S8)
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const h = boot({ state: career({ seed: 'real-1', club: 'real-madrid', age: 20, ovr: 70, seasons: 0 }) });
    await h.wait(800);
    const T = h.T;

    // Club strength on the FC scale: real where known, moving with the club's world name
    ok(T.realStrength('real-madrid') > 85 && T.realStrength('aragua-fc') < 66, 'real club strengths', [T.realStrength('real-madrid'), T.realStrength('aragua-fc')]);
    // A season keeps Copero's games (an event's "starter" too), even far below the club's level
    const low = career({ seed: 'role-kept', club: 'manchester-city', age: 20, ovr: 60, seasons: 1 });
    const coperoApps = low.seasons[0].stats.appearances;
    T.stats().seasonsSeen = 0;
    T.applyRealSeasons(low, 'boost');
    ok(low.seasons[0].stats.appearances === coperoApps && low.seasons[0].role === 'starter', 'Copero’s games and role stay', low.seasons[0]);
    // A bench season (Copero's 5-14 games) still plays them, and counts as barely playing
    const bench = career({ seed: 'bench', club: 'manchester-city', age: 18, ovr: 60, seasons: 1 });
    bench.seasons[0].role = 'substitute';
    bench.seasons[0].stats.appearances = 9;
    T.stats().seasonsSeen = 0;
    T.applyRealSeasons(bench, 'boost');
    ok(bench.seasons[0].stats.appearances === 9 && ['barely', 'fringe'].includes(bench.seasons[0].c99Role), 'a bench season keeps its games', bench.seasons[0]);

    // A season played the real way: a role, games from the club's usual matches, goals inside the real best rate
    const roles = {};
    let goals = 0, seasons = 0;
    for (let n = 0; n < 60; n++) {
        const st = career({ seed: 'real-season-' + n, club: 'manchester-city', age: 26, ovr: 90, seasons: 1, position: 'ST' });
        st.totals = { appearances: 40, goals: 20, assists: 8, cleanSheets: 0, goalsConceded: 0 };
        T.stats().seasonsSeen = 0;
        T.applyRealSeasons(st, 'boost');
        const s = st.seasons[0];
        roles[s.c99Role] = (roles[s.c99Role] || 0) + 1;
        ok(s.stats.appearances >= 1 && s.stats.appearances <= T.usualMatches('manchester-city') && s.stats.goals <= Math.round(s.stats.appearances * 0.88 * 1.1),
            'a believable season', s.stats);
        ok(st.totals.goals === s.stats.goals, 'the totals follow', [st.totals.goals, s.stats.goals]);
        if (s.c99Role === 'starter') { goals += s.stats.goals; seasons++; }
    }
    ok(roles.starter === 60, 'Copero’s regular is a starter', roles);
    ok(goals / seasons > 20 && goals / seasons < 40, 'a 90 striker scores 20-40 as a starter', goals / seasons);

    // Titles: the strongest club about half the time
    const st = career({ seed: 'titles', club: 'real-madrid', age: 26, ovr: 80, seasons: 1 });
    const odds = T.titleOdds(st, { teamId: 'real-madrid', overall: 70, c99Role: 'none', competitionTier: 1 }, 'league');
    ok(odds > 0.4 && odds < 0.6, 'Real Madrid wins La Liga about half the time', odds);
    ok(T.titleOdds(st, { teamId: 'getafe', overall: 70, c99Role: 'none', competitionTier: 1 }, 'league') < 0.02, 'Getafe hardly ever');

    // Market value: grows with OVR, falls with age; fees need a contract and a club that can pay
    const value = (ovr, age) => T.marketValue(st, ovr, age, 'real-madrid', null, 3, () => 0.5);
    ok(value(70, 25) < value(80, 25) && value(80, 25) < value(90, 25), 'value grows with OVR', [value(70, 25), value(80, 25), value(90, 25)]);
    ok(value(85, 22) > value(85, 32), 'value falls with age');
    ok(value(99, 22) <= 300e6, 'never above €300M', value(99, 22));
    st.player.marketValue = 50e6;
    // signed after every season played: at least a season left
    st.log = [{ type: 'transfer', age: st.player.age + 1, payload: { teamId: 'real-madrid' } }];
    ok(T.transferFee(st, 'manchester-city') > 0, 'a fee while under contract', T.transferFee(st, 'manchester-city'));
    ok(T.transferBudget('manchester-city') > T.transferBudget('celtic') && T.transferBudget('celtic') > T.transferBudget('aragua-fc'), 'bigger clubs have bigger budgets');
    st.log = [];
    st.contractTeamId = 'real-madrid';
    ok(T.transferFee(st, 'manchester-city') === 0, 'a free once the contract has run out');

    // Offers (study S1): clubs about where real players of the OVR play, abroad more often the better you are
    const offers = (ovr, age, club) => {
        const o = career({ seed: 'offers', club, age, ovr, seasons: 1 });
        const ids = Object.keys(T.gameData.teams).filter(id => id !== club);
        const picks = [];
        for (let n = 0; n < 200; n++) picks.push(T.pickOffer(o, ids, 'offer-' + n, 0, () => 1));
        const country = T.gameData.teams[club].country;
        return { strength: picks.reduce((a, id) => a + T.realStrength(id), 0) / picks.length, abroad: picks.filter(id => T.gameData.teams[id].country !== country).length / picks.length };
    };
    const small = offers(62, 22, 'getafe'), star = offers(86, 26, 'getafe');
    ok(small.strength > 64 && small.strength < 72, 'a 62 hears from clubs about 67', small.strength);
    ok(star.strength > 82, 'an 86 hears from the best clubs', star.strength);
    ok(small.abroad < 0.4 && star.abroad > 0.5, 'stars hear from abroad more', [small.abroad, star.abroad]);
    ok(offers(75, 33, 'getafe').strength < offers(75, 18, 'getafe').strength, 'older players lean down');

    // National team (study S5): a chance against the nation's bar, kept or taken from Copero's periods
    const spain = { fifa_code: 'ESP', international_reputation: 5 }, qatar = { fifa_code: 'QAT', international_reputation: 1 };
    ok(Math.abs(T.callUpOdds(spain, 83, 26, null) - 0.425) < 0.01, 'at Spain\'s bar: 42%', T.callUpOdds(spain, 83, 26, null));
    ok(T.callUpOdds(qatar, 70, 26, null) > 0.8 && T.callUpOdds(spain, 70, 26, null) < 0.01, 'a 70 plays for Qatar, not for Spain');
    ok(T.callUpOdds(spain, 82, 34, null) < T.callUpOdds(spain, 82, 20, null), 'near the bar, youth first');
    ok(T.callUpOdds(spain, 82, 26, true) > T.callUpOdds(spain, 82, 26, false), 'a squad player tends to stay');
    let called = 0, totalsOk = true;
    for (let n = 0; n < 40; n++) {
        const nt = career({ seed: 'nation-' + n, club: 'getafe', age: 25, ovr: 83, seasons: 2 });
        nt.player.nationality = { ...spain };
        nt.seasons.forEach(s => { s.periodIndex = 1; s.overall = 83; });
        nt.nationalTeamPeriods = [{ id: 'p1', periodIndex: 1, stats: { appearances: 18, goals: 4, assists: 2, cleanSheets: 0, goalsConceded: 0 } }];
        nt.totals = { appearances: 100, goals: 30, assists: 10, cleanSheets: 0, goalsConceded: 0 };
        T.applyNationalTeam(nt, 'boost');
        const kept = nt.nationalTeamPeriods.length === 1;
        if (kept) called++;
        if (nt.totals.appearances !== (kept ? 100 : 82)) totalsOk = false;
    }
    ok(called > 8 && called < 30, 'Copero\'s sure call-up at the bar now comes about 4 times in 10', called);
    ok(totalsOk, 'a dropped call-up takes its games off the totals');

    // Golden Glove (study S6): a race on league clean sheets, only for a starting keeper in a European top flight
    const gk = career({ seed: 'glove', club: 'real-madrid', age: 27, ovr: 88, seasons: 1, position: 'GK' });
    gk.seasons[0].stats = { appearances: 50, goals: 0, assists: 0, cleanSheets: 30, goalsConceded: 30 };
    gk.seasons[0].awards = [];
    const race = T.gloveRace(gk, 0);
    ok(race.sheets >= 13 && race.sheets <= 28 && race.mine > 15, 'a believable race', [race.sheets, race.mine]);
    T.applyGoldenGlove(gk, 0);
    ok((gk.seasons[0].awards.indexOf('golden_glove') >= 0) === (race.mine >= race.sheets), 'won exactly when ahead');

    // Character traits (1.2.0): rolled like the playing traits, about 1.6 a career, each inside its range
    const cfg = T.config();
    let traits = 0, inRange = true;
    for (let n = 0; n < 2000; n++) {
        const c = T.rollCharacter(Math.random);
        traits += Object.keys(c).length;
        for (const [k, v] of Object.entries(c)) if (!v || Math.abs(v) < T.CHARACTER[k].range[0] || Math.abs(v) > T.CHARACTER[k].range[1]) inRange = false;
    }
    ok(inRange, 'every character trait in its range');
    ok(traits / 2000 > 1.2 && traits / 2000 < 2.1, 'about 1.6 traits a career', traits / 2000);
    // The scout report: no numbers at all, more lines the longer you play
    cfg.boostCharacter = { professionalism: 20, consistency: -40, loyalty: 50 };
    const young = T.scoutReport(career({ seed: 'scout', club: 'getafe', age: 17, ovr: 60, seasons: 1 }));
    const old = T.scoutReport(career({ seed: 'scout', club: 'getafe', age: 25, ovr: 80, seasons: 9 }));
    ok(old.length > young.length && old.length === 4 && !/\d/.test(young.concat(old).join(' ')), 'the report sharpens, with no numbers', [young, old]);
    ok(old.some(l => /monk/.test(l)) && old.some(l => /invisible/.test(l)), 'the traits show in the report');
    // Character traits on a Hall of Fame card
    const traitNames = (boost) => T.careerTraits(T.careerFacts({ peak: 78, apps: 400, goals: 50, assists: 30, retiredAt: 37, boost, seasonList: [], stints: [] }), true).map(t => t[0]);
    const cfg2 = () => T.config();
    ok(traitNames({ cap: 91, character: { professionalism: 20 } }).indexOf('Unfulfilled') >= 0 && traitNames({ cap: 91, character: { professionalism: 20 } }).indexOf('Model pro') >= 0, 'unfulfilled, model pro');
    ok(traitNames(null).indexOf('Unfulfilled') < 0 && traitNames(null).indexOf('Model pro') < 0, 'no such traits on old cards');
    // Sandbox stories: one tap sets them, and switching to another leaves none of the first behind
    ok(!T.SCENARIOS.always99 && T.SCENARIOS.realistic && T.SCENARIOS.ironman, 'Always 99 is the OVR switch, not a story; the career styles are stories');
    T.applyScenario('legend');
    ok(!cfg2().preventInjuries && cfg2().offerQuality === -1 && cfg2().sandboxPerks.join() === 'fanFavourite,bornLeader' && T.activeScenario() === 'legend', 'switching stories');
    T.applyScenario('comeback');
    ok(cfg2().useCustomCurve && cfg2().customCurve.length === 30 && cfg2().customCurve[9] === 72 && T.activeScenario() === 'comeback', 'comeback curve');
    cfg2().offerQuality = 1;
    ok(T.activeScenario() === '', 'a change leaves the story');
    // Drawing on the Sandbox chart: a point maps to an age and an OVR
    const svg = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 560, height: 224 }) };
    const at = T.curveAt(svg, 48, 16);
    const end = T.curveAt(svg, 552, 188);
    ok(at.age === 16 && at.ovr === 99 && end.age === 45 && end.ovr === 40, 'chart point to age and OVR', [at, end]);
    done();
})();
