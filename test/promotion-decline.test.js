// 1.1.0 fourth round: the Retire strip under two or four cards, the Retire card by OVR (not at 34 for everyone), the
// gentler late decline, the star player's league floor, real promotion and relegation
const { ready, boot, career } = require('./boot');
let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('FAIL', name, extra !== undefined ? JSON.stringify(extra) : ''); } };
console.warn = () => {};
const boosted = (seed) => ({ copero99_stats: JSON.stringify({ seed, picked: 'boost', seasonsSeen: -1 }) });

function grid(h, n) {
    const doc = h.win.document;
    let g = doc.querySelector('.c99test-grid');
    if (!g) {
        g = doc.createElement('div');
        g.className = 'grid c99test-grid lg:grid-cols-4';
        doc.querySelector('[data-career-phase] section > div').appendChild(g);
    }
    g.textContent = '';
    for (let i = 0; i < n; i++) g.appendChild(doc.createElement('button'));
    return g;
}

(async () => {
    await ready();
    const h = boot({ state: career({ age: 25, ovr: 75, seed: 'r4', club: 'arsenal' }), store: boosted('r4') });
    await h.wait(2500);
    const T = h.T, teams = T.gameData.teams, ids = Object.keys(teams);

    // ---------- the Retire strip
    const layout = async (options) => {
        const st = career({ age: 25, ovr: 75, seed: 'r4', club: 'arsenal', step: 10 + Math.floor(Math.random() * 1000) });
        st.currentEvent = { id: 'e' + st.step, type: 'career_event', eventKey: 'giant_tattoo', options };
        h.page.state = st;
        const g = grid(h, options.length);
        await h.wait(700);
        return [g.classList.contains('c99-strip'), g.classList.contains('c99-five')];
    };
    const choice = (k) => ({ id: 'c' + k, type: 'career_choice', eventKey: 'giant_tattoo', optionKey: k });
    const club = (k) => ({ id: 'j' + k, type: 'join_club', teamId: ['chelsea', 'everton', 'fulham', 'brentford', 'wolves'][k] });
    const retire = { id: 'retire', type: 'retire' };
    ok(String(await layout([choice('accept'), choice('reject'), retire])) === 'true,false', 'two story cards + Retire: a strip');
    ok(String(await layout([club(0), club(1), club(2), club(3), retire])) === 'true,true', 'four cards + Retire: a strip');
    ok(String(await layout([club(0), club(1), club(2), club(3), club(4)])) === 'false,true', 'five clubs: 3 + 2, no strip');
    ok(String(await layout([club(0), club(1), retire, club(2)])) === 'false,false', 'four cards: Copero\'s own grid');
    ok(String(await layout([club(0), club(1), club(2)])) === 'false,false', 'three clubs: Copero\'s own grid');
    const css = [...h.win.document.querySelectorAll('style')].map(s => s.textContent).join('\n');
    ok(/\.c99-strip > :last-child > div \{ flex-direction: row/.test(css), 'the strip lays the Retire card sideways');
    ok(/\.c99-five\.c99-strip \{ grid-template-rows: minmax\(0, 1fr\) minmax\(0, 1fr\) auto/.test(css), 'the strip row takes its own height (not cut off)');

    // ---------- the Retire card by the player, not at 34 for everyone
    const share = (age, ovr, extra) => {
        let n = 0;
        for (let i = 0; i < 200; i++) {
            const st = career({ age, ovr, seed: 'tw' + i, club: 'arsenal' });
            st.seasons.forEach(s => { s.overall = ovr; Object.assign(s, extra || {}); });
            if (T.twilight(st, age, ovr).level >= 1) n++;
        }
        return n / 200;
    };
    const at34 = [share(34, 74), share(34, 88), share(34, 92)];
    ok(at34[0] > at34[1] && at34[1] > at34[2], 'a better player gets the Retire card later', at34);
    ok(at34[2] < 0.5, 'most 92s at 34 have no Retire card', at34);
    ok(share(30, 70, { stats: { appearances: 5 } }) === 0, 'never at 30, even on the bench');
    ok(share(33, 76, { c99Apps: 8, stats: { appearances: 8 } }) > share(33, 76), 'a season on the bench brings it sooner');

    // ---------- the gentler late decline
    ok(T.ageDrift(-5, 38, 88) === -2, 'an 88 drifts at most 2 a season', T.ageDrift(-5, 38, 88));
    ok(T.ageDrift(-5, 38, 70) === -1, 'a 70 drifts at most 1 a season', T.ageDrift(-5, 38, 70));
    ok(T.ageDrift(-5, 29, 88) === -5, 'under 30 Copero\'s drop stands');
    ok(T.ageDrift(-0.5, 36, 88) === -0.5 && T.ageDrift(3, 36, 80) === 3, 'small drops and growth stand');
    ok(Math.abs(T.wearCost(1.2) - 2) < 1e-9 && T.wearCost(0) === 0, 'playing on costs at most 2 a season', T.wearCost(1.2));

    // ---------- the star player's floor
    const find = (re) => ids.find(id => re.test(teams[id].name));
    const coventry = find(/^Coventry/);
    ok(!!coventry && teams[coventry].country === 'ENG', 'Coventry is in the file', coventry);
    const role = (id, ovr, tier) => {
        const st = career({ age: 39, ovr, seed: 'star', club: 'arsenal' });
        if (tier) st.teamTierOverrides = { [id]: tier };
        const event = { id: 'tw', type: 'transfer', options: [{ id: 'o', type: 'join_club', teamId: id }] };
        let stars = 0;
        for (let i = 0; i < 40; i++) { st.seed = 'star' + i; const r = T.cardRole(st, event, event.options[0]); if (r && r.star) stars++; }
        return stars;
    };
    ok(role(coventry, 67, 1) === 0, 'a 67 at Coventry in the Premier League is never its star');
    const small = ids.find(id => teams[id].tier === 1 && teams[id].country === 'BOL' && teams[id].rep[2] <= 0);
    ok(!!small && role(small, 70) > 0, 'a 70 at a small club in a small league can be its star', small);

    // ---------- real promotion
    const champ = ids.filter(id => teams[id].country === 'ENG' && teams[id].tier === 2);
    ok(champ.length >= 20, 'the Championship has its clubs', champ.length);
    const up = { champion: 0, auto: 0, playoff: 0 };
    let kept = 0, dropped = 0, places = new Set();
    for (let i = 0; i < 300; i++) {
        const st = career({ age: 24, ovr: 74, seed: 'up' + i, club: champ[i % champ.length] });
        const s = st.seasons[st.seasons.length - 1];
        s.competitionTier = 2;
        s.trophies = ['league'];
        st.totals.trophies = 1;
        T.realPromotion(st, st.seasons.length - 1);
        up[s.c99Up.how]++;
        places.add(s.c99Up.how + s.c99Up.pos);
        if (s.c99Up.how === 'champion') kept += s.trophies.indexOf('league') >= 0 ? 1 : 0;
        else dropped += s.trophies.indexOf('league') < 0 && st.totals.trophies === 0 ? 1 : 0;
        const again = JSON.stringify(s.c99Up);
        T.realPromotion(st, st.seasons.length - 1);
        if (JSON.stringify(s.c99Up) !== again) { ok(false, 'decided once'); break; }
    }
    ok(up.champion > 90 && up.champion < 150 && up.auto > 75 && up.playoff > 50, 'champions, 2nd and the play-offs', up);
    ok(kept === up.champion && dropped === up.auto + up.playoff, 'only champions keep the trophy (and the totals follow)', [kept, dropped]);
    ok(places.has('auto2') && places.has('playoff6') && !places.has('playoff7') && !places.has('auto3'), 'the places are the Championship\'s', [...places]);
    // Brazil: four go up, no play-offs
    const bra = ids.find(id => teams[id].country === 'BRA' && teams[id].tier === 2);
    if (bra) {
        const hows = new Set();
        for (let i = 0; i < 100; i++) {
            const st = career({ age: 24, ovr: 74, seed: 'br' + i, club: bra });
            const s = st.seasons[st.seasons.length - 1];
            s.competitionTier = 2; s.trophies = ['league'];
            T.realPromotion(st, st.seasons.length - 1);
            hows.add(s.c99Up.how + s.c99Up.pos);
        }
        ok(![...hows].some(x => /playoff/.test(x)) && hows.has('auto4'), 'Série B: four up, no play-offs', [...hows]);
    }

    // The Living world's table follows (seasonResult on the booted career: its seed is the world's)
    const home = champ[0];
    const st = career({ age: 26, ovr: 74, seed: 'r4', club: home });
    const placeOf = (setup, i) => {
        const s = st.seasons[i];
        s.competitionTier = 2; s.trophies = []; s.relegated = false; delete s.c99Up;
        setup(s);
        const r = T.seasonResult(st, i);
        return r && r.comps.find(c => c.key === 'league');
    };
    let autoOk = 0, poOk = 0, downOk = 0, missed = 0, n = 0;
    for (let i = 0; i < st.seasons.length; i++) {
        n++;
        const a = placeOf(s => { s.c99Up = { how: 'auto', pos: 2 }; }, i);
        if (a && a.pos === 2 && a.up === 'auto' && a.note === 'promoted') autoOk++;
        const p = placeOf(s => { s.c99Up = { how: 'playoff', pos: 5 }; }, i);
        if (p && p.pos === 5 && p.up === 'playoff') poOk++;
        const d = placeOf(() => {}, i);
        if (d && d.pos > 2) downOk++;
        if (d && d.up === 'missed') missed++;
    }
    ok(autoOk === n && poOk === n, 'promoted in 2nd / through the play-offs from 5th', [autoOk, poOk, n]);
    ok(downOk === n, 'a club that stayed down is never in the top two', [downOk, n]);
    // Relegation in Ligue 1: the bottom two, or 16th after the play-off
    const fra = ids.find(id => teams[id].country === 'FRA' && teams[id].tier === 1);
    const fst = career({ age: 26, ovr: 74, seed: 'r4', club: fra });
    const bottoms = new Set();
    for (let i = 0; i < fst.seasons.length; i++) {
        const s = fst.seasons[i];
        s.competitionTier = 1; s.relegated = true; s.trophies = [];
        const c = T.seasonResult(fst, i).comps.find(x => x.key === 'league');
        bottoms.add(c.table.length - c.pos);
    }
    ok([...bottoms].every(b => b <= 2), 'relegated from Ligue 1: the bottom two or the play-off place', [...bottoms]);

    // A season played in Vanilla keeps Copero's promotion (no c99Up): champions
    const v = T.seasonResult(st, 0);
    st.seasons[0].c99Up = undefined; st.seasons[0].trophies = ['league'];
    ok(T.seasonResult(st, 0).comps.find(c => c.key === 'league').pos === 1, 'Copero\'s own promotion (its trophy): champions');

    console.log(pass + ' passed, ' + fail + ' failed');
    process.exit(fail ? 1 : 0);
})();
