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
