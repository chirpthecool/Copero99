// Real continental places and Europe's third cup, the script's own trophies, tournament numbers and the position change
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true }) };
    const start = career({ seed: 'europe-1', club: 'arsenal', position: 'LW', age: 25, ovr: 84, seasons: 0 });
    const h = boot({ state: start, store });
    // Copero's texts, where the script adds its own events' texts
    const el = h.win.document.querySelector('[data-career-phase]');
    const messages = { careerEvents: { fan_backlash: { options: { stay_and_fight: { label: 'Stay and fight' } }, variants: {} },
        position_change: { options: { accept: { label: 'Accept', negativeOutcome: { description: 'Temporary -2 OVR' } }, reject: { label: 'Reject' } } } } };
    el.__reactFiber$test.child.memoizedProps.messages = messages;
    await h.wait(1500);
    h.win.document.querySelector('[data-pick="boost"]').click();
    await h.wait(800);
    const T = h.T;
    const state = h.page.state;

    // The first season's places come from the real 2025-26 table
    const eng = T.lastTable(state, 0, 'ENG');
    ok(eng.slice(0, 5).join() === T.REAL_TABLES.ENG.slice(0, 5).join(), 'real English order first', eng.slice(0, 5));
    ok(['coventry', 'ipswich', 'hull-city'].every(id => eng.indexOf(id) >= 17), 'promoted clubs at the bottom', eng.slice(17));
    const q = T.qualifiers(state, 0, 'UEFA');
    const cup = (id) => q.get(id) || null;
    ok(T.REAL_TABLES.ENG.slice(0, 4).every(id => cup(id) === 'continental_primary'), 'top four in the big cup');
    ok(cup(T.REAL_TABLES.ENG[4]) === 'continental_secondary' && cup(T.REAL_TABLES.ENG[5]) === 'continental_secondary', '5th and the cup place (passed down) in the second cup',
        [cup(T.REAL_TABLES.ENG[4]), cup(T.REAL_TABLES.ENG[5])]);
    ok(cup(T.REAL_TABLES.ENG[6]) === 'continental_tertiary', '7th in the third cup', cup(T.REAL_TABLES.ENG[6]));
    ok(!cup(T.REAL_TABLES.ENG[10]), '11th nowhere');
    ok(!Object.keys(T.gameData.teams).some(id => T.gameData.teams[id].country === 'RUS' && q.has(id)), 'Russian clubs banned');
    const counts = {};
    for (const key of q.values()) counts[key] = (counts[key] || 0) + 1;
    ok(counts.continental_primary >= 40 && counts.continental_secondary >= 15 && counts.continental_tertiary >= 20, 'every cup has a field', counts);
    ok(T.placeZones('ENG', 'UEFA').join() === '4,5,6', 'English zones', T.placeZones('ENG', 'UEFA'));
    ok(T.placeZones('BRA', 'CONMEBOL').join() === '6,12,12', 'Brazil: no third cup', T.placeZones('BRA', 'CONMEBOL'));
    const conmebol = T.qualifiers(state, 0, 'CONMEBOL');
    ok(conmebol.get(T.REAL_TABLES.BRA[0]) === 'continental_primary' && conmebol.get(T.REAL_TABLES.BRA[6]) === 'continental_secondary', 'Brazil in the Libertadores and the Sudamericana');
    ok(![...conmebol.values()].includes('continental_tertiary'), 'no third cup outside Europe');

    // The script's own trophies
    const season = { trophies: [], awards: [] };
    T.addOwnTrophy(state, season, 'continental_tertiary');
    T.addOwnTrophy(state, season, 'continental_tertiary');
    ok(T.ownTrophies(season).join() === 'continental_tertiary', 'an own trophy once', season.c99Won);

    // Your numbers at a tournament: a game a round, your share of the stretch's goals
    const fake = { player: { nationality: { confederation: 'UEFA' } }, nationalTeamPeriods: [{ ageStart: 26, ageEnd: 27, stats: { appearances: 14, goals: 7, assists: 4, cleanSheets: 0 } }] };
    const n = T.tournamentNumbers(fake, 26, { key: 'world_cup', called: true, res: 'Winner', lv: 3, confed: 'UEFA' });
    ok(n && n.games === 8 && n.goals === 4 && n.assists === 2, 'World Cup numbers', n);
    ok(T.tournamentNumbers(fake, 26, { key: 'world_cup', called: false, res: 'Group stage', lv: 0 }) === null, 'not called: no numbers');
    ok(T.tournamentPoints(fake, 26, [{ key: 'world_cup', called: true, res: 'Winner', lv: 3, confed: 'UEFA' }], false) > 3, 'a big World Cup counts for the Ballon d’Or');

    // The manager's new position: one of Copero's events becomes it
    T.POSITION_EVENT.chance = 1;
    const s = h.page.state;
    s.currentEvent = { id: 'ev-pos', type: 'career_event', eventKey: 'training_extra', variantKey: 'preseason_camp',
        options: [{ id: 'a', type: 'career_choice', eventKey: 'training_extra', optionKey: 'accept' }, { id: 'b', type: 'career_choice', eventKey: 'training_extra', optionKey: 'reject' }] };
    h.page.state = { ...s };
    await h.wait(800);
    const ev = h.page.state.currentEvent;
    ok(ev.eventKey === 'c99_position' && ev.options.length === 2 && ev.options[0].c99Position && ev.options[1].c99Position === '', 'the event becomes a position change', ev);
    ok(messages.careerEvents.c99_position && /winger|striker|midfielder/.test(messages.careerEvents.c99_position.description), 'its texts are there', messages.careerEvents.c99_position);
    ok(T.POSITION_MOVES.LW.indexOf(ev.c99Position.to) >= 0, 'a realistic move', ev.c99Position);
    // Copero's own position change always becomes it, keeping its outcome lines (and its effects, at the click)
    T.POSITION_EVENT.chance = 0;
    h.page.state = { ...h.page.state, currentEvent: { id: 'ev-copero', type: 'career_event', eventKey: 'position_change',
        options: [{ id: 'c', type: 'career_choice', eventKey: 'position_change', optionKey: 'accept' }, { id: 'd', type: 'career_choice', eventKey: 'position_change', optionKey: 'reject' }] } };
    await h.wait(800);
    const own = h.page.state.currentEvent;
    ok(own.eventKey === 'c99_position' && own.c99Position.copero, 'Copero’s position change names a real position', own.c99Position);
    ok(messages.careerEvents.c99_position.options.move.negativeOutcome, 'its -2 line stays on the move card', messages.careerEvents.c99_position.options.move);
    // Taken: the next stretch plays in the new position, with Copero's role for it
    T.stats().positionMove = { step: Number(h.page.state.step), to: 'ST' };
    h.page.state = { ...h.page.state, currentEvent: null };
    await h.wait(800);
    ok(h.page.state.player.position === 'ST' && h.page.state.player.role === 'attacker', 'the move takes effect', h.page.state.player);

    // Your own Conference League win only upgrades your table place: a Champions League place stays one
    const cl = career({ seed: 'europe-1', club: 'arsenal', age: 25, ovr: 84, seasons: 2 });
    const top = [...T.qualifiers(cl, 1, 'UEFA')].find(([, cup]) => cup === 'continental_primary')[0];
    cl.seasons.forEach(s => { s.teamId = top; s.trophies = []; s.competitionTier = 1; });
    cl.seasons[0].c99Won = ['continental_tertiary'];
    ok(T.continentalEntry(cl, 1, top, T.gameData.teams[top]) === 'continental_primary', 'a Conference winner in the Champions League places stays there', top);
    const low = [...T.qualifiers(cl, 1, 'UEFA')].find(([id, cup]) => cup === 'continental_tertiary' && T.gameData.teams[id].country === 'ENG');
    if (low) {
        cl.seasons.forEach(s => { s.teamId = low[0]; });
        ok(T.continentalEntry(cl, 1, low[0], T.gameData.teams[low[0]]) === 'continental_secondary', 'a Conference winner from a Conference place moves up', low);
    }
    done();
})();
