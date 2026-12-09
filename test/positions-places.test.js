// Positions over a career (the years' drift, moving back with a new club or manager), the league places history and the
// role chip's playing-time tip
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true }) };
    const h = boot({ state: career({ seed: 'pos-1', club: 'arsenal', position: 'CAM', age: 20, ovr: 70, seasons: 0 }), store });
    await h.wait(1500);
    h.win.document.querySelector('[data-pick="boost"]').click();
    await h.wait(800);
    const T = h.T;

    // The years' drift: rare at 31, likelier each year, halved for a player still sharp; never before 31
    const d31 = T.driftChance(31, 75, 2), d35 = T.driftChance(35, 75, 2), d37 = T.driftChance(37, 75, 2);
    ok(T.driftChance(30, 75, 2) <= 0 && d31 > 0 && d31 < d35 && d35 < d37 && d37 < 0.35, 'drift grows with age, gently', [d31, d35, d37]);
    ok(T.driftChance(35, 88, 2) < d35, 'a sharp player drifts less', T.driftChance(35, 88, 2));
    ok(T.driftChance(35, 75, 1) < T.driftChance(35, 75, 3), 'longer decisions, more chance');
    // A CAM drifts to CM or up front, never always to CM
    const to = {};
    for (let n = 0; n < 400; n++) {
        const st = career({ seed: 'drift-' + n, club: 'arsenal', position: 'CAM', age: 36, ovr: 76, seasons: 10 });
        st.currentEvent = { id: 'ev-' + n, type: 'transfer', options: [] };
        Object.assign(T.stats(), { positionsDrifted: 0, positionChanged: null, positionHome: 'CAM', positionMove: null });
        T.applyPositionMove(st, 'boost');
        if (st.player.position !== 'CAM') to[st.player.position] = (to[st.player.position] || 0) + 1;
    }
    const drifted = Object.values(to).reduce((a, b) => a + b, 0);
    ok(drifted > 20 && drifted < 160 && to.CM && to.ST && to.CM < drifted * 0.75, 'a CAM drifts now and then, to CM or ST', to);

    // Moving back: a new club or manager may play you in your own position again, never within the cooldown, and the
    // same decision always decides the same way
    const back = (opts) => {
        let moved = 0;
        for (let n = 0; n < 300; n++) {
            const st = career({ seed: 'back-' + n, club: opts.club, position: 'ST', age: opts.age || 26, ovr: 78, seasons: 6 });
            st.step = opts.step;
            st.currentEvent = { id: 'b-' + n, type: 'transfer', options: [] };
            const coachNow = T.clubManager(st, opts.club, st.seasons.length - 1);
            Object.assign(T.stats(), { positionHome: 'LW', positionMove: null, positionsDrifted: 1,
                positionChanged: { step: 1, club: 'arsenal', coach: opts.keepCoach && coachNow ? coachNow.manager.name : '', why: opts.why || 'manager' } });
            T.applyPositionMove(st, 'boost');
            if (st.player.position === 'LW') moved++;
        }
        return moved / 300;
    };
    const newClub = back({ club: 'chelsea', step: 6 });
    // (the odds are scaled by the rolled Versatile trait, which differs from run to run)
    const expected = 0.5 * T.versatile();
    ok(Math.abs(newClub - expected) < 0.12, 'a new club plays you back home about half the time (times Versatile)', [newClub, expected]);
    ok(back({ club: 'chelsea', step: 2 }) === 0, 'never within the cooldown');
    ok(back({ club: 'arsenal', step: 6, keepCoach: true }) === 0, 'same club and manager: no change');
    const afterDrift = back({ club: 'chelsea', step: 6, why: 'drift', age: 33 });
    ok(afterDrift > 0 && afterDrift < 0.3, 'after the years moved you, going back is rare', afterDrift);
    ok(back({ club: 'chelsea', step: 6, why: 'drift', age: 36 }) === 0, 'and never late in a career');
    const once = career({ seed: 'same', club: 'chelsea', position: 'ST', age: 26, ovr: 78, seasons: 6 });
    const twice = career({ seed: 'same', club: 'chelsea', position: 'ST', age: 26, ovr: 78, seasons: 6 });
    for (const st of [once, twice]) {
        st.step = 6;
        st.currentEvent = { id: 'same-ev', type: 'transfer', options: [] };
        Object.assign(T.stats(), { positionHome: 'LW', positionMove: null, positionChanged: { step: 1, club: 'arsenal', coach: '', why: 'manager' } });
        T.applyPositionMove(st, 'boost');
    }
    ok(once.player.position === twice.player.position, 'the same decision, the same answer', [once.player.position, twice.player.position]);

    // Older saves: the new fields default, and a career seen mid-way takes its position as its own
    Object.assign(T.stats(), { positionHome: '', positionChanged: null });
    const mid = career({ seed: 'mid', club: 'arsenal', position: 'RB', age: 27, ovr: 74, seasons: 5 });
    T.applyPositionMove(mid, 'boost');
    ok(T.stats().positionHome === 'RB', 'a career seen mid-way keeps its position as its own', T.stats().positionHome);

    // The league places history: none before a season, then one entry per season with a league
    ok(T.placeHistory(career({ seed: 'none', club: 'arsenal', seasons: 0 })).length === 0, 'no places before the first season');
    const st = career({ seed: 'pos-1', club: 'arsenal', age: 25, ovr: 75, seasons: 6 });
    st.seasons.forEach(s => { s.teamId = 'arsenal'; s.competitionTier = 1; });
    h.page.state = st;
    await h.wait(1500);
    const w = T.world();
    for (let i = 0; i < 6; i++) if (w.results[i] === undefined) w.results[i] = T.seasonResult(h.page.state, i) || false;
    const places = T.placeHistory(h.page.state);
    ok(places.length === 6 && places.every(p => p.pos >= 1 && p.pos <= p.n && p.league), 'a place for every season', places);

    // The role chip's tip says what the role means in games, on every card (the Stay card too)
    const card = h.win.document.createElement('div');
    const box = card.appendChild(h.win.document.createElement('span'));
    T.roleChip(card, box, { id: 'arsenal', role: 'substitute', own: 'substitute', gap: -9, keeper: false, why: '', star: false, deal: '', trait: null });
    const chip = card.querySelector('.c99-card-role');
    const tip = chip.title || chip.dataset.c99Tip || '';
    ok(/Bench: plays rarely/.test(tip), 'the Stay card’s dot explains the playing time', tip);
    done();
})();
