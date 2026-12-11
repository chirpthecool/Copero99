// The Living world over long careers: clubs move between divisions, cup places and continental winners make sense, and
// the award races stay believable
const { ready, boot, career, checks } = require('./boot');

const CLUBS = ['getafe', 'real-betis', 'arsenal', 'everton', 'napoli'];

async function longCareer(seed) {
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true }) };
    const h = boot({ state: career({ seed, club: CLUBS[0], age: 16, ovr: 60, seasons: 0 }), store });
    await h.wait(1500);
    h.win.document.querySelector('[data-pick="boost"]').click();
    await h.wait(800);
    // 24 seasons at a few clubs, 5 seasons each
    const st = career({ seed, club: CLUBS[0], age: 40, ovr: 78, seasons: 24 });
    st.seasons.forEach((s, i) => { s.teamId = CLUBS[Math.floor(i / 5) % CLUBS.length]; s.competitionTier = 1; });
    st.currentTeamId = st.seasons[23].teamId;
    h.page.state = st;
    await h.wait(1500);
    const state = h.page.state;
    const world = h.T.world();
    for (let i = 0; i < state.seasons.length; i++) if (world.results[i] === undefined) world.results[i] = h.T.seasonResult(state, i) || false;
    return { h, state, world, T: h.T };
}

(async () => {
    await ready();
    const { ok, done } = checks();
    const stats = { thirdBig: 0, thirdWins: 0, thirdBigWins: 0, seasons: 0, boot: [] };
    for (const seed of ['realism-1', 'realism-2', 'realism-3']) {
        const { state, world, T } = await longCareer(seed);
        const teams = T.gameData.teams;
        // Every division keeps its size, and the clubs a table sent down play in the division below next season
        for (const country of ['ESP', 'ENG', 'ITA', 'GER']) {
            const sizes = (i) => { const at = T.divisionsAt(state, country, i).tiers; const n = {}; for (const id in at) n[at[id]] = (n[at[id]] || 0) + 1; return JSON.stringify(n); };
            const first = sizes(0);
            for (let i = 1; i < 24; i++) ok(sizes(i) === first, seed + ' ' + country + ' divisions keep their size at ' + i, [first, sizes(i)]);
        }
        for (let i = 0; i < 23; i++) {
            const result = world.results[i];
            const league = result && result.comps.find(c => c.key === 'league');
            if (!league || league.tier !== 1) continue;
            const below = !!T.gameData.leagues[result.country + ':2'];
            if (!below) continue;
            const next = T.divisionsAt(state, result.country, i + 1).tiers;
            const own = state.seasons[i + 1].teamId;
            const gone = league.table.slice(league.table.length - 2).filter(id => id !== own);
            ok(gone.every(id => next[id] === 2), seed + ' relegated clubs leave the top flight after age ' + result.age, gone.map(id => id + ':' + next[id]));
        }
        // Continental cups: every winner played that cup, and nobody plays a smaller cup than its league place gave it
        for (let i = 1; i < 24; i++) {
            const result = world.results[i];
            if (!result) continue;
            const q = T.qualifiers(state, i, teams[result.teamId].confed);
            for (const comp of result.comps) {
                if (!/^continental_/.test(comp.key) || !comp.champ || comp.champ === result.teamId) continue;
                ok(q.get(comp.champ) === comp.key, seed + ' ' + comp.key + ' winner ' + comp.champ + ' played it at age ' + result.age, q.get(comp.champ));
                if (comp.key === 'continental_tertiary') {
                    stats.thirdWins++;
                    if (teams[comp.champ].rep[1] >= 4) stats.thirdBigWins++;
                }
            }
            const prev = T.lastTable(state, i, 'GER');
            const top = prev.slice(0, 4).filter(id => q.has(id));
            ok(top.every(id => q.get(id) === 'continental_primary'), seed + ' Germany’s top four play the Champions League at age ' + result.age, top.map(id => id + ':' + q.get(id)));
            for (const [id, key] of q) if (key === 'continental_tertiary' && teams[id].rep[1] >= 4) { stats.thirdBig++; if (teams[id].rep[0] >= 4) stats.giants = (stats.giants || 0) + 1; }
            stats.seasons++;
            // The Golden Boot's winner scores what real top scorers do
            const race = T.bootRace(state, i);
            stats.boot.push(race.goals);
            ok(race.goals <= 45, seed + ' a believable Golden Boot at age ' + result.age, [race.champ, race.goals]);
        }
    }
    // Barcelona or Real Madrid in the Conference League: almost never (3 careers, 69 seasons)
    ok((stats.giants || 0) <= 3, 'giants hardly ever in the third cup', stats.giants);
    console.log('giants in the third cup a season', (stats.thirdBig / stats.seasons).toFixed(2), '· its winners that were giants', stats.thirdBigWins + '/' + stats.thirdWins,
        '· Golden Boot goals', Math.min(...stats.boot) + '-' + Math.max(...stats.boot));
    done();
})();
