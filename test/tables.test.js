// League tables over a long career: strong clubs near the top, believable movement from one season to the next, no
// small promoted club winning a top flight, no league won by the same club every single season
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const SEASONS = 24;
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true }) };
    const h = boot({ state: career({ seed: 'tables-t', club: 'getafe', age: 16, ovr: 60, seasons: 0 }), store });
    await h.wait(1500);
    h.win.document.querySelector('[data-pick="boost"]').click();
    await h.wait(800);
    const st = career({ seed: 'tables-t', club: 'getafe', age: 40, ovr: 75, seasons: SEASONS });
    st.seasons.forEach(s => { s.teamId = 'getafe'; s.competitionTier = 1; s.trophies = []; });
    h.page.state = st;
    await h.wait(1500);
    const T = h.T, state = h.page.state, world = T.world();
    for (let i = 0; i < SEASONS; i++) if (world.results[i] === undefined) world.results[i] = T.seasonResult(state, i) || false;
    for (const country of ['ENG', 'ITA', 'GER', 'FRA']) {
        const tables = [];
        for (let i = 1; i <= SEASONS; i++) tables.push(T.lastTable(state, i, country));
        const champs = tables.map(t => t[0]);
        ok(champs.every(id => T.realStrength(id) >= 74), country + ': every champion a strong club', champs.filter(id => T.realStrength(id) < 74));
        const most = Math.max(...Object.values(champs.reduce((m, id) => ((m[id] = (m[id] || 0) + 1), m), {})));
        ok(most < SEASONS, country + ': not one champion every season', most);
        let moves = 0, n = 0;
        tables.forEach((t, i) => {
            if (!i) return;
            t.forEach((id, place) => {
                const before = tables[i - 1].indexOf(id);
                if (before >= 0) { moves += Math.abs(before - place); n++; }
            });
        });
        const avg = moves / n;
        ok(avg > 1.8 && avg < 3.6, country + ': clubs move a few places a season', avg.toFixed(2));
        // The strongest clubs mostly finish in the top half
        const top3 = Object.keys(T.gameData.teams).filter(id => T.gameData.teams[id].country === country && T.gameData.teams[id].tier === 1)
            .sort((a, b) => T.realStrength(b) - T.realStrength(a)).slice(0, 3);
        const places = tables.flatMap(t => top3.filter(id => t.indexOf(id) >= 0).map(id => t.indexOf(id) + 1));
        ok(places.filter(p => p <= t10(tables[0])).length >= places.length * 0.8, country + ': its biggest clubs finish in the top half', places);
    }
    done();
})();
const t10 = (table) => Math.ceil(table.length / 2);
