// The season history sheet: the place tile opens it, the Club view (your club by default, club search with crests), the
// other views, and switching between them
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true }) };
    const h = boot({ state: career({ seed: 'hist-1', club: 'arsenal', age: 20, ovr: 70, seasons: 0 }), store });
    await h.wait(1500);
    h.win.document.querySelector('[data-pick="boost"]').click();
    await h.wait(800);
    const T = h.T;
    const doc = h.win.document;
    const modal = () => doc.getElementById('copero99-modal');
    const panel = () => modal().querySelector('.c99-places-view');
    const key = (node, k) => node.dispatchEvent(new h.win.KeyboardEvent('keydown', { key: k, bubbles: true }));
    const type = (input, text) => { input.value = text; input.dispatchEvent(new h.win.Event('input', { bubbles: true })); };

    // Search: case, spaces and accents ignored; whole name, start, word, part, then letters in order; nothing for nothing
    const ids = ['arsenal', 'chelsea', 'manchester-city', 'manchester-united', 'real-madrid', 'atletico-madrid'].filter(id => T.gameData.teams[id]);
    const name = (id) => T.gameData.teams[id].name;
    ok(ids.length >= 4, 'test clubs exist', ids);
    ok(T.searchClubs('', ids).length === 0 && T.searchClubs('   ', ids).length === 0, 'empty search, no results');
    ok(T.searchClubs('  ARSEN ', ids)[0] === 'arsenal', 'case and spaces ignored', T.searchClubs('  ARSEN ', ids));
    const manc = T.searchClubs('manchester', ids);
    ok(manc.length >= 2 && manc.every(id => /manchester/i.test(name(id))), 'a part finds every club with it', manc);
    ok(T.searchClubs('zzqx', ids).length === 0, 'no match, no results');
    if (ids.indexOf('real-madrid') >= 0) ok(T.searchClubs('rlmdr', ids)[0] === 'real-madrid', 'letters in order find a club', T.searchClubs('rlmdr', ids));
    ok(T.searchClubs('a', ids, 2).length === 2, 'results are capped');
    const accent = Object.keys(T.gameData.teams).find(id => /[À-ſ]/.test(T.gameData.teams[id].name));
    if (accent) ok(T.searchClubs(T.gameData.teams[accent].name.normalize('NFD').replace(/[̀-ͯ]/g, ''), [accent])[0] === accent, 'accents ignored', accent);

    // No history yet: the sheet opens on an empty state
    T.openPlaceHistory(h.page.state);
    ok(modal() && /after your first season/.test(panel().textContent), 'no seasons: an empty state', panel() && panel().textContent);

    // A career: 3 seasons at Arsenal, then 3 at Chelsea
    const st = career({ seed: 'hist-1', club: 'chelsea', age: 25, ovr: 75, seasons: 6 });
    st.seasons.forEach((s, i) => { s.teamId = i < 3 ? 'arsenal' : 'chelsea'; s.competitionTier = 1; });
    h.page.state = st;
    await h.wait(1500);
    const w = T.world();
    for (let i = 0; i < 6; i++) if (w.results[i] === undefined) w.results[i] = T.seasonResult(h.page.state, i) || false;
    const state = h.page.state;
    ok(T.historyClubs(state)[0] === 'chelsea' && T.historyClubs(state)[1] === 'arsenal', 'your clubs first, the latest first', T.historyClubs(state).slice(0, 3));
    const mine = T.placeHistory(state);
    ok(mine.length === 6 && mine.every(p => p.yours && typeof p.pts === 'number' && typeof p.gd === 'number'), 'your places with points and goal difference', mine[0]);
    const chelsea = T.placeHistory(state, 'chelsea');
    ok(chelsea.length === 6 && chelsea.filter(p => p.yours).length === 3, 'a club’s seasons in your tables, three of them with you', chelsea.map(p => p.yours));

    // The sheet opens on your current club
    T.openPlaceHistory(state);
    ok(panel().dataset.view === 'club', 'Club view first');
    ok(/Chelsea/.test(panel().querySelector('.c99-places-club').textContent) && /Your club/.test(panel().querySelector('.c99-places-club').textContent), 'your current club by default');
    ok(panel().querySelectorAll('.c99-vote').length === 6, 'one row per season of the club', panel().querySelectorAll('.c99-vote').length);

    // Search, arrows and Enter pick a club; Escape closes the list but not the window; × goes back to your club
    let input = panel().querySelector('.c99-club-search input');
    type(input, 'arsen');
    const list = panel().querySelector('.c99-club-list');
    ok(!list.hidden && list.querySelector('.c99-club-option .c99-crest'), 'results show with crests');
    ok(input.getAttribute('aria-expanded') === 'true' && input.getAttribute('aria-activedescendant'), 'the list is announced, the first result active');
    key(input, 'Escape');
    ok(list.hidden && modal(), 'Escape closes the list, not the window');
    type(input, 'arsen');
    key(input, 'ArrowDown');
    key(input, 'ArrowUp');
    key(input, 'Enter');
    ok(/Arsenal/.test(panel().querySelector('.c99-places-club').textContent), 'Enter picks the club', panel().querySelector('.c99-places-club').textContent);
    ok(panel().querySelector('.c99-places-you'), 'your seasons there are marked');
    type(panel().querySelector('.c99-club-search input'), 'qqqzz');
    ok(/No club called/.test(panel().querySelector('.c99-club-list').textContent), 'no results: a clear message');
    panel().querySelector('.c99-club-clear').click();
    ok(/Your club/.test(panel().querySelector('.c99-places-club').textContent), '× goes back to your club');

    // Every view, back and forth, twice: each draws, none fails, and the picked club stays picked
    type(panel().querySelector('.c99-club-search input'), 'arsenal');
    key(panel().querySelector('.c99-club-search input'), 'Enter');
    for (let round = 0; round < 2; round++) {
        for (const v of T.PLACE_VIEWS) {
            modal().querySelector('[data-view="' + v.key + '"][role="tab"]').click();
            ok(panel().dataset.view === v.key && !/couldn’t be shown/.test(panel().textContent) && panel().children.length > 0, 'view ' + v.key + ' draws');
        }
    }
    modal().querySelector('[data-view="club"][role="tab"]').click();
    ok(/Arsenal/.test(panel().querySelector('.c99-places-club').textContent), 'switching views keeps the picked club');
    key(modal().querySelector('[role="tab"].active'), 'ArrowRight');
    ok(panel().dataset.view === 'career' && doc.activeElement === modal().querySelector('[role="tab"].active'), 'arrow keys move between tabs');
    ok(panel().querySelectorAll('.c99-vote').length === 6 && panel().querySelector('svg.c99-place-chart'), 'career places: chart and every season');
    const pts = [...panel().querySelectorAll('svg.c99-place-chart .pt')];
    ok(pts.length === 6 && pts.every(p => /Age \d+ · .+\n\d+\w\w of \d+ · .+ pts/.test(p.getAttribute('data-c99-tip'))) && pts[0].getAttribute('tabindex') === '0', 'every point has a hover box with the season', pts[0] && pts[0].getAttribute('data-c99-tip'));
    modal().querySelector('[data-view="records"]').click();
    ok(panel().querySelectorAll('.c99-record').length === 6, 'records: six cards');

    // A club with a single season: rows but no chart; a club with no picture: its letter instead
    const one = T.historyClubs(state).find(id => T.placeHistory(state, id).length === 1);
    if (one) {
        modal().querySelector('[data-view="club"]').click();
        input = panel().querySelector('.c99-club-search input');
        type(input, T.gameData.teams[one].name);
        const pick = [...panel().querySelectorAll('.c99-club-option')].findIndex(o => o.textContent.indexOf(T.gameData.teams[one].name) >= 0);
        for (let k = 0; k < pick; k++) key(input, 'ArrowDown');
        key(input, 'Enter');
        ok(panel().querySelectorAll('.c99-vote').length === 1 && !panel().querySelector('svg.c99-place-chart'), 'a single season: one row, no chart');
    }
    const logo = T.gameData.teams.arsenal.logo;
    T.gameData.teams.arsenal.logo = '';
    modal().querySelector('[data-view="career"]').click();
    ok(panel().querySelector('.c99-crest.none'), 'a missing crest shows its letter');
    T.gameData.teams.arsenal.logo = logo;

    // The place tile above the table is the button that opens the sheet
    doc.querySelector('#copero99-modal .btn-row .btn:last-child').click();
    await h.wait(1500);
    const tile = doc.querySelector('#copero99-table button.c99-standing');
    ok(tile && !doc.querySelector('.c99-lt-histbtn') && tile.type === 'button' && /season history/.test(tile.getAttribute('aria-label')), 'the place tile is the button', tile && tile.outerHTML.slice(0, 160));
    if (tile) {
        tile.click();
        ok(modal() && /Season history/.test(modal().querySelector('h4').textContent), 'clicking it opens the season history');
    }
    done();
})();
