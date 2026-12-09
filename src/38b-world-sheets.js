    // ========================================================================
    // Windows of the Living world (1.2.1): a season in full, opened from its age in Copero's season table, and the
    // Ballon d'Or year by year, opened from its row in the box
    // ========================================================================

    // Your share of the league's minutes, in words
    const ROLE_WORDS = { starter: 'Starter', rotation: 'Rotation', fringe: 'Squad player', barely: 'Barely played', none: 'Didn’t play' };
    // A place in a vote as a small pill in the medal's colours (gold, silver, bronze, then quieter)
    function placePill(place) {
        if (!place) return el('span', 'c99-place none', '—');
        const pill = el('span', 'c99-place ' + MEDAL_TIERS.find(([upTo]) => place <= upTo)[1], place === 1 ? 'Winner' : ordinal(place));
        pill.setAttribute('aria-label', place === 1 ? 'Winner' : ordinal(place) + ' place');
        return pill;
    }
    // A big number with its small label, like the numbers under Copero's player card
    function statTile(value, label) {
        const tile = el('div', 'c99-stat');
        tile.append(el('b', '', String(value)), el('small', '', label));
        return tile;
    }
    // The trophies and awards of a season, as pictures
    function seasonTrophies(state, season) {
        const nat = state.player.nationality || {};
        const keys = (Array.isArray(season.trophies) ? season.trophies : []).concat(Array.isArray(season.awards) ? season.awards : []);
        const box = el('div', 'c99-sheet-trophies');
        for (const key of keys) {
            const src = FIXED_TROPHY_IMAGES[key] || trophyImage(key, season.teamId, season.competitionTier, nat.confederation);
            const pic = picture(src, trophyName(key, season.teamId, season.competitionTier, nat.confederation));
            if (pic) {
                pic.title = trophyName(key, season.teamId, season.competitionTier, nat.confederation);
                box.appendChild(pic);
            }
        }
        for (const key of ownTrophies(season)) box.appendChild(Object.assign(picture(OWN_TROPHY_IMAGES[key], TROPHY_NAMES[key]), { title: TROPHY_NAMES[key] }));
        return box.children.length ? box : null;
    }
    /**
     * One season in full: your club, role, OVR and value at the top, your
     * numbers and trophies, then the league table beside the season's other
     * competitions, its awards and your country.
     */
    function seasonSheet(state, index) {
        const season = state.seasons[index];
        const mine = worldOf(state);
        const result = mine ? mine.results[index] : undefined;
        const nat = state.player.nationality || {};
        const keeper = playerRole(state.player) === 'goalkeeper';
        const wrap = el('div', 'c99-world c99-sheet');
        const hero = wrap.appendChild(el('div', 'c99-sheet-hero'));
        const team = gameData.teams[season.teamId];
        if (team && /^#[0-9a-f]{6}$/i.test(team.color || '')) hero.style.setProperty('--club', team.color);
        const crest = picture(clubLogo(season.teamId), '');
        if (crest) hero.appendChild(el('span', 'c99-sheet-crest')).appendChild(crest);
        const who = hero.appendChild(el('div', 'c99-sheet-who'));
        who.appendChild(el('b', '', clubName(season.teamId)));
        const role = ROLE_WORDS[season.c99Role];
        const sub = [trophyName('league', season.teamId, season.competitionTier, nat.confederation), 'Age ' + season.age, season.suspended ? 'Suspended' : role].filter(Boolean);
        who.appendChild(el('small', '', sub.join(' · ')));
        const badges = hero.appendChild(el('div', 'c99-sheet-badges'));
        if (Number.isFinite(season.marketValue)) badges.appendChild(statTile(money(season.marketValue), 'Value'));
        badges.appendChild(ovrBadge(season.overall, 'big', 'OVR'));
        const s = season.stats || {};
        const numbers = wrap.appendChild(el('div', 'c99-sheet-stats'));
        numbers.appendChild(statTile(Number(s.appearances) || 0, 'Games'));
        if (keeper) {
            numbers.appendChild(statTile(Number(s.cleanSheets) || 0, 'Clean sheets'));
            numbers.appendChild(statTile(Number(s.goalsConceded) || 0, 'Conceded'));
        } else {
            numbers.appendChild(statTile(Number(s.goals) || 0, 'Goals'));
            numbers.appendChild(statTile(Number(s.assists) || 0, 'Assists'));
        }
        const next = state.seasons[index + 1];
        const change = next ? Number(next.overall) - Number(season.overall) : null;
        if (change !== null) numbers.appendChild(statTile((change > 0 ? '+' : '') + change, 'OVR after'));
        const trophies = seasonTrophies(state, season);
        if (trophies) numbers.appendChild(trophies);
        if (!result) {
            wrap.appendChild(el('div', 'c99-world-hint', result === undefined ? 'Working out the results…' : 'This club isn’t in the game’s club list, so there are no results.'));
            return wrap;
        }
        const cols = wrap.appendChild(el('div', 'c99-sheet-cols'));
        const table = standingsView(state, result, null);
        if (table) {
            const col = cols.appendChild(el('div'));
            col.appendChild(el('div', 'c99-world-label', trophyName('league', result.teamId, result.tier, nat.confederation)));
            col.appendChild(table);
        }
        const side = cols.appendChild(el('div'));
        const cups = clubSeason(state, result, null);
        // (the league is the table beside)
        const league = result.comps.findIndex(c => c.key === 'league');
        if (table && league >= 0 && cups.children[league]) cups.children[league].remove();
        if (cups.children.length) {
            side.appendChild(el('div', 'c99-world-label', 'Cups'));
            side.appendChild(cups);
        }
        side.appendChild(el('div', 'c99-world-label', 'Awards'));
        side.appendChild(awardSeason(state, index, result, null, { sheet: true }));
        side.appendChild(el('div', 'c99-world-label', 'Your country'));
        side.appendChild(nationBlock(state, result, null, index, true));
        return wrap;
    }
    // A row of Copero's season table is a stretch of one to three seasons: a tab for each
    function openSeasonSheet(state, period) {
        const seasons = state.seasons.map((s, i) => ({ s, i })).filter(({ s }) => Number(s.periodIndex) === period);
        if (!seasons.length) return;
        let at = seasons[0].i;
        const body = el('div', 'c99-sheet-wrap');
        const draw = () => {
            body.textContent = '';
            if (seasons.length > 1) {
                const tabs = body.appendChild(el('div', 'c99-sheet-tabs'));
                tabs.setAttribute('role', 'tablist');
                for (const { s, i } of seasons) {
                    const tab = tabs.appendChild(el('button', i === at ? 'active' : '', 'Age ' + s.age));
                    tab.type = 'button';
                    tab.setAttribute('role', 'tab');
                    tab.setAttribute('aria-selected', String(i === at));
                    tab.addEventListener('click', () => { at = i; draw(); });
                }
            }
            body.appendChild(seasonSheet(state, at));
        };
        draw();
        const first = seasons[0].s;
        const last = seasons[seasons.length - 1].s;
        openModal(seasons.length > 1 ? 'Ages ' + first.age + '–' + last.age : 'Age ' + first.age, '', { body: body, wide: true });
    }
    // Copero's season table: a played row's age opens that stretch (fitSeasonTable marks them)
    function onAgeClick(e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        const age = e.target.closest && e.target.closest('[data-c99-period]');
        if (!age || !currentState) return;
        e.preventDefault();
        e.stopPropagation();
        openSeasonSheet(seasonLanded() ? liveState || currentState : currentState, Number(age.dataset.c99Period));
    }

    /**
     * The Ballon d'Or year by year: your record, every vote (your place and
     * who won).
     */
    function openBallonSheet(state) {
        const mine = worldOf(state);
        if (!mine) return;
        const nat = state.player.nationality || {};
        const wrap = el('div', 'c99-world c99-sheet');
        const votes = state.seasons.map((season, i) => ({ season, i, bdo: mine.results[i] && mine.results[i].bdo }));
        const places = votes.map(v => (v.bdo ? v.bdo.place : 0));
        const summary = wrap.appendChild(el('div', 'c99-sheet-stats'));
        summary.appendChild(statTile(places.filter(p => p === 1).length, 'Won'));
        summary.appendChild(statTile(places.filter(p => p >= 1 && p <= 3).length, 'Podiums'));
        summary.appendChild(statTile(places.filter(p => p > 0).length + ' of ' + votes.length, 'Nominated'));
        const best = places.filter(p => p > 0).sort((a, b) => a - b)[0];
        summary.appendChild(statTile(best ? ordinal(best) : '—', 'Best'));
        const cols = wrap.appendChild(el('div', 'c99-sheet-cols'));
        const left = cols.appendChild(el('div'));
        left.appendChild(el('div', 'c99-world-label', 'Every vote'));
        const list = left.appendChild(el('div', 'c99-votes'));
        list.setAttribute('role', 'table');
        for (const { season, i, bdo } of votes) {
            const row = list.appendChild(el('div', 'c99-vote' + (bdo && bdo.place === 1 ? ' won' : '')));
            row.setAttribute('role', 'row');
            row.appendChild(el('span', 'c99-vote-age', String(season.age)));
            const club = row.appendChild(el('span', 'c99-vote-club'));
            const crest = picture(clubLogo(season.teamId), '');
            if (crest) club.appendChild(crest);
            club.appendChild(el('span', '', clubName(season.teamId, true)));
            row.appendChild(placePill(bdo ? bdo.place : 0));
            const winner = row.appendChild(el('span', 'c99-vote-winner'));
            if (!bdo) winner.append('—');
            else if (bdo.place === 1) winner.append(el('b', '', 'You'));
            else if (bdo.champ) {
                const nation = bdo.nation || winnerNation(state, i, bdo.champ, bdo.slot || bdo.pos);
                const flag = nation && picture(gameData.flags[nation], (gameData.countries[nation] || {}).name || nation);
                if (flag) {
                    flag.classList.add('c99-flag');
                    winner.appendChild(flag);
                }
                const pic = picture(clubLogo(bdo.champ), '');
                if (pic) winner.appendChild(pic);
                winner.append(bdo.champ === season.teamId ? 'A teammate' : clubName(bdo.champ, true), bdo.pos ? el('small', '', ' · ' + bdo.pos) : '');
            }
        }
        openModal(trophyName('ballon_dor', null, null, nat.confederation), '', { body: wrap, wide: true });
    }
    // A club's league seasons in your tables: { index, age, teamId, tier, pos, n, pts, gd, zone, league, note, up, yours } for
    // every season it played in your league (your own club when `id` is left out: every season you had a league)
    function placeHistory(state, id) {
        const mine = worldOf(state);
        const nat = state.player.nationality || {};
        const out = [];
        state.seasons.forEach((season, index) => {
            const result = mine && mine.results[index];
            const comp = result && result.comps.find(c => c.key === 'league');
            if (!comp || !comp.pos || !Array.isArray(comp.table)) return;
            const club = id || result.teamId;
            const at = comp.table.indexOf(club);
            if (at < 0) return;
            const row = tableRows(state, result, comp)[at];
            out.push({ index, age: season.age, teamId: club, tier: Number(comp.tier) || 1, pos: at + 1, n: comp.table.length, pts: row.pts, gd: row.gd,
                zone: leagueZone(state, result, comp)(at + 1) || 'mid', league: trophyName('league', result.teamId, comp.tier, nat.confederation),
                note: club === result.teamId ? comp.note || '' : '', up: club === result.teamId ? comp.up || '' : '', yours: club === result.teamId });
        });
        return out;
    }
    // The clubs whose seasons the sheet can show: every club of your league tables, yours first (newest first)
    function historyClubs(state) {
        const mine = worldOf(state);
        const own = [];
        const others = new Set();
        state.seasons.forEach((season, index) => {
            const result = mine && mine.results[index];
            const comp = result && result.comps.find(c => c.key === 'league');
            if (!comp || !Array.isArray(comp.table)) return;
            if (own.indexOf(result.teamId) < 0) own.unshift(result.teamId);
            comp.table.forEach(id => others.add(id));
        });
        return own.concat([...others].filter(id => own.indexOf(id) < 0));
    }
    // Club search: case and accents ignored, spaces trimmed; a whole name beats its start, a word's start, a part of it,
    // then its letters in order ("rmd" finds Real Madrid). Best first, at most `limit`
    const foldName = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    function nameScore(query, name) {
        const n = foldName(name);
        if (!query || !n) return 0;
        if (n === query) return 100;
        if (n.startsWith(query)) return 80;
        if (n.split(/[\s.\-']+/).some(word => word.startsWith(query))) return 60;
        if (n.indexOf(query) >= 0) return 40;
        const letters = query.replace(/ /g, '');
        let k = 0;
        for (const ch of n) if (ch === letters[k]) k++;
        return k === letters.length ? 10 : 0;
    }
    function searchClubs(query, ids, limit = 8) {
        const q = foldName(query);
        if (!q) return [];
        return ids.map((id, order) => ({ id, order, score: Math.max(nameScore(q, clubName(id)), nameScore(q, clubName(id, true))) }))
            .filter(hit => hit.score > 0)
            .sort((a, b) => b.score - a.score || a.order - b.order)
            .slice(0, limit).map(hit => hit.id);
    }
    // A club's crest, or its first letter in a circle when the game has no picture or it doesn't load
    function crestOf(id) {
        const wrap = el('span', 'c99-crest');
        wrap.appendChild(el('i', '', (clubName(id, true) || '?').charAt(0).toUpperCase()));
        const img = picture(clubLogo(id), '');
        if (img) {
            img.addEventListener('error', () => wrap.classList.add('none'));
            wrap.appendChild(img);
        } else wrap.classList.add('none');
        return wrap;
    }
    // One season as a row: the age, a club, the place pill and the rest of the line
    function placeRow(s, club, rest) {
        const row = el('div', 'c99-vote' + (s.pos === 1 && s.tier === 1 ? ' won' : ''));
        row.setAttribute('role', 'row');
        row.appendChild(el('span', 'c99-vote-age', String(s.age)));
        const name = row.appendChild(el('span', 'c99-vote-club'));
        name.append(crestOf(club), el('span', '', clubName(club, true)));
        row.appendChild(el('span', 'c99-place-pos ' + s.zone, ordinal(s.pos) + ' of ' + s.n));
        const tail = row.appendChild(el('span', 'c99-vote-winner'));
        tail.append(...[].concat(rest));
        return row;
    }
    const placeLine = (s) => [s.league, el('small', '', ' · ' + s.pts + ' pts · ' + (s.gd > 0 ? '+' : '') + s.gd)];
    function placeList(rows, make) {
        const list = el('div', 'c99-votes');
        list.setAttribute('role', 'table');
        rows.slice().reverse().forEach(s => list.appendChild(make(s)));
        return list;
    }
    const emptyHint = (text) => el('div', 'c99-world-hint c99-places-empty', text);

    // The sheet's views, in tab order: each draws into `box` (add one here to add a tab)
    const PLACE_VIEWS = [
        { key: 'club', label: 'Club', draw: clubPlacesView },
        { key: 'career', label: 'Career places', draw: careerPlacesView },
        { key: 'titles', label: 'Titles', draw: titlesView },
        { key: 'moves', label: 'Ups & downs', draw: movesView },
        { key: 'records', label: 'Records', draw: recordsView },
    ];
    // A club's seasons in your league: the club you play for unless you searched for another
    function clubPlacesView(state, ui, box) {
        const own = ui.own;
        box.appendChild(clubSearch(state, ui));
        const id = ui.club || own;
        const rows = placeHistory(state, id);
        const head = box.appendChild(el('div', 'c99-places-club'));
        head.append(crestOf(id), el('b', '', clubName(id)), el('small', '', id === own ? 'Your club' : 'In your league tables'));
        if (!rows.length) {
            box.appendChild(emptyHint(id === own ? 'Your club’s seasons show here after its first season with you.' : 'No seasons of this club in your league tables.'));
            return;
        }
        const summary = box.appendChild(el('div', 'c99-sheet-stats'));
        summary.appendChild(statTile(rows.filter(s => s.pos === 1 && s.tier === 1).length, 'League titles'));
        summary.appendChild(statTile(ordinal(rows.reduce((a, b) => (b.tier < a.tier || (b.tier === a.tier && b.pos < a.pos) ? b : a)).pos), 'Best'));
        summary.appendChild(statTile(rows.filter(s => s.yours).length, 'With you'));
        summary.appendChild(statTile(rows.length, rows.length === 1 ? 'Season' : 'Seasons'));
        if (rows.length > 1) box.appendChild(placeChart(rows));
        box.appendChild(placeList(rows, s => {
            const row = placeRow(s, id, placeLine(s));
            if (s.yours && id !== own) row.querySelector('.c99-vote-club').appendChild(el('em', 'c99-places-you', 'You'));
            return row;
        }));
    }
    // Every league place of your career, club by club
    function careerPlacesView(state, ui, box) {
        const seasons = placeHistory(state);
        if (!seasons.length) return box.appendChild(emptyHint('Your league places show here after your first season.'));
        const summary = box.appendChild(el('div', 'c99-sheet-stats'));
        const top = seasons.filter(s => s.tier === seasons.reduce((best, x) => Math.min(best, x.tier), 9));
        const best = top.reduce((a, b) => (b.pos < a.pos ? b : a));
        summary.appendChild(statTile(seasons.filter(s => s.pos === 1 && s.tier === 1).length, 'League titles'));
        summary.appendChild(statTile(ordinal(best.pos), 'Best' + (best.tier > 1 ? ' (' + best.league + ')' : '')));
        summary.appendChild(statTile((seasons.reduce((sum, s) => sum + s.pos, 0) / seasons.length).toFixed(1), 'Average place'));
        summary.appendChild(statTile(seasons.length, seasons.length === 1 ? 'Season' : 'Seasons'));
        box.appendChild(placeChart(seasons));
        box.appendChild(el('div', 'c99-world-label', 'Every season'));
        box.appendChild(placeList(seasons, s => placeRow(s, s.teamId, placeLine(s))));
    }
    // The seasons you won something, with its pictures
    function titlesView(state, ui, box) {
        const won = state.seasons.map((season, index) => ({ season, index, pics: seasonTrophies(state, season) })).filter(x => x.pics);
        if (!won.length) return box.appendChild(emptyHint('Your trophies and awards show here once you win one.'));
        const list = box.appendChild(el('div', 'c99-votes'));
        list.setAttribute('role', 'table');
        won.reverse().forEach(({ season, pics }) => {
            const row = list.appendChild(el('div', 'c99-vote c99-title-row'));
            row.setAttribute('role', 'row');
            row.appendChild(el('span', 'c99-vote-age', String(season.age)));
            const name = row.appendChild(el('span', 'c99-vote-club'));
            name.append(crestOf(season.teamId), el('span', '', clubName(season.teamId, true)));
            row.appendChild(pics);
        });
    }
    // Promotions, relegations and lost play-offs
    function movesView(state, ui, box) {
        const moves = placeHistory(state).filter(s => s.note === 'promoted' || s.note === 'relegated' || s.up === 'missed');
        if (!moves.length) return box.appendChild(emptyHint('No promotions or relegations yet.'));
        box.appendChild(placeList(moves, s => placeRow(s, s.teamId, [
            el('b', 'c99-move ' + (s.note === 'promoted' ? 'up' : s.note === 'relegated' ? 'down' : 'missed'),
                s.note === 'promoted' ? '▲ Promoted' + (s.up === 'playoff' ? ' (play-offs)' : '') : s.note === 'relegated' ? '▼ Relegated' : 'Lost the play-offs'),
            el('small', '', (s.note ? ' from ' : ' in ') + s.league)])));
    }
    // Your bests and worsts: places, points and goal difference
    function recordsView(state, ui, box) {
        const seasons = placeHistory(state);
        if (!seasons.length) return box.appendChild(emptyHint('Your records show here after your first season.'));
        const pick = (better) => seasons.reduce((a, b) => (better(b, a) ? b : a));
        const place = (a, b) => a.tier < b.tier || (a.tier === b.tier && a.pos < b.pos);
        const records = [
            ['Best finish', pick(place), s => ordinal(s.pos) + ' of ' + s.n],
            ['Worst finish', pick((a, b) => place(b, a)), s => ordinal(s.pos) + ' of ' + s.n],
            ['Most points', pick((a, b) => a.pts > b.pts), s => s.pts + ' pts'],
            ['Fewest points', pick((a, b) => a.pts < b.pts), s => s.pts + ' pts'],
            ['Best goal difference', pick((a, b) => a.gd > b.gd), s => (s.gd > 0 ? '+' : '') + s.gd],
            ['Worst goal difference', pick((a, b) => a.gd < b.gd), s => (s.gd > 0 ? '+' : '') + s.gd],
        ];
        const grid = box.appendChild(el('div', 'c99-records'));
        for (const [label, s, value] of records) {
            const card = grid.appendChild(el('div', 'c99-record'));
            card.appendChild(el('small', '', label));
            card.appendChild(el('b', '', value(s)));
            const who = card.appendChild(el('span', 'c99-vote-club'));
            who.append(crestOf(s.teamId), el('span', '', clubName(s.teamId, true) + ' · age ' + s.age + ' · ' + s.league));
        }
    }
    // The search box of the Club view: a list of matching clubs under it (arrows, Enter, Escape), and × back to your club
    let searchCount = 0;
    function clubSearch(state, ui) {
        const ids = historyClubs(state);
        const listId = 'c99-club-list-' + (++searchCount);
        const wrap = el('div', 'c99-club-search');
        const field = wrap.appendChild(el('label', 'c99-club-field'));
        field.insertAdjacentHTML('beforeend', icon('search'));
        const input = field.appendChild(el('input'));
        Object.assign(input, { type: 'text', value: ui.query, placeholder: 'Search the clubs of your league tables', autocomplete: 'off', spellcheck: false });
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-label', 'Search clubs');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-controls', listId);
        input.setAttribute('aria-expanded', 'false');
        const clear = field.appendChild(el('button', 'c99-club-clear'));
        clear.type = 'button';
        clear.innerHTML = icon('close');
        clear.setAttribute('aria-label', 'Back to your club');
        setTip(clear, 'Back to your club');
        clear.hidden = !ui.query && (!ui.club || ui.club === ui.own);
        const list = wrap.appendChild(el('div', 'c99-club-list'));
        list.id = listId;
        list.setAttribute('role', 'listbox');
        list.hidden = true;
        let hits = [];
        let active = -1;
        const mark = () => {
            [...list.children].forEach((option, k) => option.setAttribute('aria-selected', String(k === active)));
            const on = list.children[active];
            if (on && on.id) {
                input.setAttribute('aria-activedescendant', on.id);
                if (on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
            } else input.removeAttribute('aria-activedescendant');
        };
        const close = () => {
            list.hidden = true;
            input.setAttribute('aria-expanded', 'false');
            active = -1;
            mark();
        };
        const choose = (id) => {
            ui.club = id;
            ui.query = '';
            ui.redraw(true);
        };
        const show = () => {
            ui.query = input.value;
            clear.hidden = !input.value && (!ui.club || ui.club === ui.own);
            list.textContent = '';
            hits = searchClubs(input.value, ids);
            active = hits.length ? 0 : -1;
            if (!foldName(input.value)) return close();
            if (!hits.length) list.appendChild(el('div', 'c99-club-none', 'No club called “' + input.value.trim() + '” in your league tables'));
            hits.forEach((id, k) => {
                const option = list.appendChild(el('div', 'c99-club-option'));
                option.id = listId + '-' + k;
                option.setAttribute('role', 'option');
                const seasons = placeHistory(state, id).length;
                option.append(crestOf(id), el('span', '', clubName(id)), el('small', '', seasons + (seasons === 1 ? ' season' : ' seasons')));
                // (mousedown, so the box keeps focus and doesn't close first)
                option.addEventListener('mousedown', (e) => { e.preventDefault(); choose(id); });
            });
            list.hidden = false;
            input.setAttribute('aria-expanded', 'true');
            mark();
        };
        input.addEventListener('input', show);
        input.addEventListener('focus', () => { if (foldName(input.value)) show(); });
        input.addEventListener('blur', close);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (list.hidden) show();
                if (!hits.length) return;
                active = (active + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length;
                mark();
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (!list.hidden && hits[active]) choose(hits[active]);
            } else if (e.key === 'Escape' && (!list.hidden || input.value)) {
                // (the first Escape closes the list or empties the box; only the next one closes the window)
                e.stopPropagation();
                if (!list.hidden) close();
                else { input.value = ''; show(); }
            }
        });
        clear.addEventListener('click', () => {
            ui.club = ui.own;
            ui.query = '';
            ui.redraw(true);
        });
        return wrap;
    }
    // The history sheet: tabs for the views, the Club view first (your current club)
    function openPlaceHistory(state, view) {
        const last = state.seasons[state.seasons.length - 1];
        const ui = { view: PLACE_VIEWS.some(v => v.key === view) ? view : 'club', own: last ? last.teamId : '', club: '', query: '' };
        const wrap = el('div', 'c99-world c99-sheet c99-places');
        const tabs = wrap.appendChild(el('div', 'c99-sheet-tabs'));
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', 'History views');
        const panel = wrap.appendChild(el('div', 'c99-places-view'));
        panel.setAttribute('role', 'tabpanel');
        panel.id = 'c99-places-view';
        ui.redraw = (focusSearch) => {
            tabs.textContent = '';
            PLACE_VIEWS.forEach((v, k) => {
                const on = v.key === ui.view;
                const tab = tabs.appendChild(el('button', on ? 'active' : '', v.label));
                tab.type = 'button';
                tab.setAttribute('role', 'tab');
                tab.setAttribute('aria-selected', String(on));
                tab.setAttribute('aria-controls', panel.id);
                tab.tabIndex = on ? 0 : -1;
                tab.dataset.view = v.key;
                tab.addEventListener('click', () => { ui.view = v.key; ui.redraw(); tabs.querySelector('.active').focus(); });
                tab.addEventListener('keydown', (e) => {
                    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                    e.preventDefault();
                    ui.view = PLACE_VIEWS[(k + (e.key === 'ArrowRight' ? 1 : PLACE_VIEWS.length - 1)) % PLACE_VIEWS.length].key;
                    ui.redraw();
                    tabs.querySelector('.active').focus();
                });
            });
            panel.textContent = '';
            panel.dataset.view = ui.view;
            if (!state.seasons.length) panel.appendChild(emptyHint('Your history shows here after your first season.'));
            else if (!worldOf(state)) panel.appendChild(emptyHint('Working out the results…'));
            else {
                try {
                    PLACE_VIEWS.find(v => v.key === ui.view).draw(state, ui, panel);
                } catch (e) {
                    console.warn('[99] history view failed:', e);
                    panel.textContent = '';
                    panel.appendChild(emptyHint('This view couldn’t be shown. Try another tab, or reopen it after the next season.'));
                }
            }
            if (focusSearch) {
                const input = panel.querySelector('.c99-club-search input');
                if (input) input.focus();
            }
        };
        ui.redraw();
        openModal('Season history', '', { body: wrap, wide: true });
    }
    // The line of places, drawn in SVG like Football Manager's league history: a thin line, a gridline and the age under
    // every season, the place in a small label over each point (only the notable ones when seasons are packed), and a
    // hover box with the season in full. Each season sits by its own league's size, so an 18-club league isn't squashed
    // by a 30-club one
    function placeChart(seasons) {
        const W = 640, H = 230, padX = 40, padTop = 30, padBottom = 14;
        const sizes = [...new Set(seasons.map(s => Math.max(2, s.n)))];
        const x = (k) => (seasons.length === 1 ? W / 2 : padX + 10 + k * (W - padX - 24) / (seasons.length - 1));
        const y = (pos, n) => padTop + (pos - 1) * (H - padTop - padBottom) / (Math.max(2, n) - 1);
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (H + 34));
        svg.setAttribute('class', 'c99-place-chart');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'League places by age: ' + seasons.map(s => s.age + ', ' + ordinal(s.pos)).join('; '));
        const add = (tag, attrs, text, parent) => {
            const node = (parent || svg).appendChild(document.createElementNS(ns, tag));
            Object.keys(attrs).forEach(key => node.setAttribute(key, attrs[key]));
            if (text !== undefined) node.textContent = text;
            return node;
        };
        // The places marked down the side: 1st, the middle and the last (in words when the leagues differ in size)
        const one = sizes.length === 1 ? sizes[0] : 0;
        [[0, '1st'], [0.5, 'Middle'], [1, 'Last']].forEach(([at, word]) => {
            const pos = one ? Math.round(1 + at * (one - 1)) : 0;
            const lineY = one ? y(pos, one) : padTop + at * (H - padTop - padBottom);
            add('line', { x1: padX - 4, x2: W - 6, y1: lineY, y2: lineY, class: 'grid' });
            add('text', { x: padX - 8, y: lineY + 3, class: 'axis', 'text-anchor': 'end' }, one ? ordinal(pos) : word);
        });
        // A gridline and the age under every season (every few on a long career)
        const every = Math.ceil(seasons.length / 26);
        seasons.forEach((s, k) => {
            add('line', { x1: x(k), x2: x(k), y1: padTop - 14, y2: H, class: 'col' });
            if (k % every === 0 || k === seasons.length - 1) add('text', { x: x(k), y: H + 14, class: 'axis', 'text-anchor': 'middle' }, String(s.age));
        });
        // One stretch of line per league (a move between divisions, or years away, breaks it), labelled when there's more than one
        let run = [];
        const runs = [run];
        seasons.forEach((s, k) => {
            if (k && (s.tier !== seasons[k - 1].tier || s.league !== seasons[k - 1].league || s.index !== seasons[k - 1].index + 1)) runs.push(run = []);
            run.push(k);
        });
        const CHAR = 6.5;
        let labelEnd = 0;
        runs.forEach((part, r) => {
            const lower = seasons[part[0]].tier > 1;
            if (part.length > 1) add('polyline', { points: part.map(k => x(k) + ',' + y(seasons[k].pos, seasons[k].n)).join(' '), class: 'line' + (lower ? ' lower' : '') });
            if (runs.length < 2) return;
            // (each league's name in the room up to the next one, cut short when it doesn't fit; the last one may move
            // left into free room rather than run off the edge)
            const name = seasons[part[0]].league;
            const last = r + 1 === runs.length;
            const end = last ? W - 2 : x(runs[r + 1][0]) - 6;
            let start = x(part[0]) - (r ? 0 : 4);
            if (last) start = Math.max(labelEnd + 8, Math.min(start, end - name.length * CHAR));
            const fits = Math.floor((end - start) / CHAR);
            if (fits < 3) return;
            const shown = name.length > fits ? name.slice(0, fits - 1) + '…' : name;
            add('text', { x: start, y: H + 30, class: 'league' }, shown);
            labelEnd = start + shown.length * CHAR;
        });
        // The points: a dot, its place in a label over it, and a wide invisible ring that takes the hover
        const step = seasons.length > 1 ? (W - padX - 24) / (seasons.length - 1) : W;
        const runOf = seasons.map((s, k) => runs.findIndex(part => part.indexOf(k) >= 0));
        const notable = (k) => {
            const s = seasons[k], before = seasons[k - 1], after = seasons[k + 1];
            if (s.pos === 1 || !before || !after || runOf[k - 1] !== runOf[k] || runOf[k + 1] !== runOf[k]) return true;
            return (s.pos < before.pos && s.pos < after.pos) || (s.pos > before.pos && s.pos > after.pos);
        };
        seasons.forEach((s, k) => {
            const cx = x(k), cy = y(s.pos, s.n);
            const point = add('g', { class: 'pt ' + s.zone + (s.tier > 1 ? ' lower' : ''), tabindex: '0' });
            const pts = typeof s.pts === 'number' ? ' · ' + s.pts + ' pts · ' + (s.gd > 0 ? '+' : '') + s.gd + ' GD' : '';
            point.setAttribute('data-c99-tip', 'Age ' + s.age + ' · ' + clubName(s.teamId, true) + '\n' + ordinal(s.pos) + ' of ' + s.n + ' · ' + s.league + pts);
            point.setAttribute('aria-label', 'Age ' + s.age + ', ' + clubName(s.teamId, true) + ', ' + ordinal(s.pos) + ' of ' + s.n + ', ' + s.league);
            add('circle', { cx, cy, r: Math.max(8, Math.min(16, step / 2)), class: 'hit' }, undefined, point);
            add('circle', { cx, cy, r: 3.5, class: 'dot' }, undefined, point);
            if (step >= 30 || notable(k)) {
                const text = ordinal(s.pos);
                const w = text.length * 6 + 10;
                add('rect', { x: cx - w / 2, y: cy - 25, width: w, height: 16, rx: 4, class: 'tag' }, undefined, point);
                add('text', { x: cx, y: cy - 13.5, class: 'tag-text', 'text-anchor': 'middle' }, text, point);
            }
        });
        return svg;
    }
