    // ========================================================================
    // The league table (1.2.1): a season's whole table in the style of Copero's season table, beside the Living world box
    // on wide screens (under the panel) and under it otherwise. It shows the season the box shows, and plays along while
    // a season is played
    // ========================================================================

    // The zones of a table, in the legend's order, and what each means (a cup by its name in that league's confederation)
    const ZONE_ORDER = ['title', 'cl', 'el', 'ecl', 'up', 'po', 'relpo', 'rel'];
    const ZONE_CUPS = { cl: 'continental_primary', el: 'continental_secondary', ecl: 'continental_tertiary' };
    const ZONE_WORDS = { title: 'Champions', up: 'Promotion', po: 'Promotion play-offs', relpo: 'Relegation play-off', rel: 'Relegation' };
    const zoneName = (zone, teamId) => (ZONE_CUPS[zone] ? trophyName(ZONE_CUPS[zone], teamId, 1) : ZONE_WORDS[zone]);
    // A row's height and the gap under it (the rows are placed by hand, so they can move while a season is played)
    const TABLE_ROW = 26;
    const TABLE_GAP = 2;
    const LIVE_STEPS = 6;
    // The floating box never gets shorter than this, even beside a short Living world box
    const TABLE_MIN_HEIGHT = 280;

    /**
     * A season's table with made-up but steady numbers: the points
     * (leaguePoints), then wins, draws and losses that add up to them (fewer
     * draws at the ends of the table) and a goal difference that follows the
     * wins and losses. The same season always gets the same table.
     */
    function tableRows(state, result, comp) {
        const n = comp.table.length;
        const salt = comp.other ? 'tier' + comp.tier : '';
        const points = leaguePoints(state, result, n, salt);
        const games = 2 * (n - 1);
        const rng = salt ? careerRng(state, 'table', result.age, salt) : careerRng(state, 'table', result.age);
        const rows = comp.table.map((id, i) => {
            const pts = points[i];
            let draws = clamp(Math.round(games * (0.27 - 0.1 * Math.abs(pts / games - 1.35)) + 1.5 * gauss(rng)), 0, games);
            while (draws > 0 && ((pts - draws) % 3 || (pts - draws) / 3 + draws > games)) draws--;
            if ((pts - draws) % 3) draws = pts % 3;
            const won = (pts - draws) / 3;
            const lost = Math.max(0, games - won - draws);
            return { id, place: i + 1, pts, won, draws, lost, games, gd: Math.round(1.3 * (won - lost) + 3 * gauss(rng)) };
        });
        // Level on points: the better goal difference is the one above
        for (let i = 1; i < n; i++) if (rows[i].pts === rows[i - 1].pts && rows[i].gd >= rows[i - 1].gd) rows[i].gd = rows[i - 1].gd - 1 - Math.floor(rng() * 3);
        return rows;
    }
    // The table part way through the season (`share` of it played): each club's numbers so far, in the order they stand in
    function tableAt(rows, share, rng) {
        const now = rows.map(row => {
            const scale = (k) => Math.round(k * share);
            const pts = share >= 1 ? row.pts : Math.max(0, Math.round(row.pts * share + (1 - share) * 4 * gauss(rng)));
            return Object.assign({}, row, { pts, won: scale(row.won), draws: scale(row.draws), lost: scale(row.lost), games: scale(row.games), gd: scale(row.gd) });
        });
        return now.sort((a, b) => b.pts - a.pts || b.gd - a.gd || a.place - b.place);
    }
    // One club's row: its place (a pill in its zone's colour, like the age in Copero's table), crest, name and numbers
    function tableRow(row, zone, mine) {
        const line = el('div', 'c99-lt-row' + (mine ? ' me' : ''));
        line.setAttribute('role', 'row');
        const team = gameData.teams[row.id];
        if (team && /^#[0-9a-f]{6}$/i.test(team.color || '')) line.style.setProperty('--club', team.color);
        line.appendChild(el('span', 'c99-lt-pos', ''));
        const club = line.appendChild(el('span', 'c99-lt-club'));
        const crest = picture(clubLogo(row.id), '');
        if (crest) club.appendChild(crest);
        club.appendChild(el('b', '', clubName(row.id, true)));
        club.appendChild(repPips(row.id));
        for (const key of ['games', 'won', 'draws', 'lost', 'gd', 'pts']) line.appendChild(el('span', 'c99-lt-num ' + key));
        line.setAttribute('aria-label', clubName(row.id));
        fillRow(line, row, zone);
        return line;
    }
    // A club's name at home as five small pips (the strength the tables play it at), its three names on hover, as they
    // stand now (the Living world moves them season by season)
    function repPips(id) {
        const rep = repOf(id);
        const pips = el('span', 'c99-lt-rep');
        const level = clamp(rep[0], 0, 5);
        for (let k = 1; k <= 5; k++) pips.appendChild(el('i', k <= level ? 'on' : ''));
        if (eliteOf(id)[0]) pips.classList.add('elite');
        pips.setAttribute('role', 'img');
        const text = 'Name now: ' + REP_NAMES.map((name, k) => name + ' ' + clamp(rep[k], 0, 5) + '/5').join(' · ');
        pips.setAttribute('aria-label', text);
        setTip(pips, text);
        return pips;
    }
    function fillRow(line, row, zone) {
        const cells = line.children;
        const z = zone(row.place);
        line.className = 'c99-lt-row' + (z ? ' z-' + z : '') + (line.classList.contains('me') ? ' me' : '');
        setText(cells[0], String(row.place));
        ['games', 'won', 'draws', 'lost'].forEach((key, k) => setText(cells[2 + k], String(row[key])));
        setText(cells[6], (row.gd > 0 ? '+' : '') + row.gd);
        setText(cells[7], String(row.pts));
    }
    /**
     * A season's league table: its competition as the head, the clubs in
     * rows, and the zones that were used as a key. `ticks`: the season is
     * being played, so the table runs from its first weeks to the end (a step
     * each tick of the Living world) and the rows move to their places.
     */
    function standingsView(state, result, ticks, shown) {
        const comp = shown || (result && result.comps.find(c => c.key === 'league'));
        if (!comp || !comp.table || !comp.table.length) return null;
        const nat = state.player.nationality || {};
        const wrap = el('div', 'c99-lt');
        const zone = leagueZone(state, result, comp);
        const rows = tableRows(state, result, comp);
        const table = wrap.appendChild(el('div', 'c99-lt-table'));
        table.setAttribute('role', 'table');
        table.setAttribute('aria-label', trophyName('league', result.teamId, comp.tier, nat.confederation) + ', age ' + result.age);
        const head = table.appendChild(el('div', 'c99-lt-row c99-lt-cols'));
        head.setAttribute('role', 'row');
        for (const [text, cls, title] of [['#', 'c99-lt-pos', 'Place'], ['Club', 'c99-lt-club', ''], ['P', 'c99-lt-num', 'Played'], ['W', 'c99-lt-num', 'Won'], ['D', 'c99-lt-num', 'Drawn'],
            ['L', 'c99-lt-num', 'Lost'], ['GD', 'c99-lt-num gd', 'Goal difference'], ['Pts', 'c99-lt-num pts', 'Points']]) {
            const cell = head.appendChild(el('span', cls, text));
            cell.setAttribute('role', 'columnheader');
            if (title) cell.title = title;
        }
        const body = table.appendChild(el('div', 'c99-lt-body'));
        body.style.height = (rows.length * (TABLE_ROW + TABLE_GAP) - TABLE_GAP) + 'px';
        const lines = new Map();
        const place = (order) => order.forEach((row, i) => {
            const line = lines.get(row.id);
            fillRow(line, Object.assign({}, row, { place: i + 1 }), zone);
            line.style.transform = 'translateY(' + i * (TABLE_ROW + TABLE_GAP) + 'px)';
        });
        for (const row of rows) lines.set(row.id, body.appendChild(tableRow(row, zone, row.id === result.teamId)));
        if (ticks) {
            const rng = careerRng(state, 'table-live', result.age);
            place(tableAt(rows, 0.1, rng));
            ticks.push((at) => place(at >= LIVE_STEPS ? rows : tableAt(rows, 0.1 + 0.9 * at / LIVE_STEPS, rng)));
        } else place(rows);
        // The key: only the zones this table has
        const used = ZONE_ORDER.filter(z => rows.some(row => zone(row.place) === z));
        if (used.length) {
            const key = wrap.appendChild(el('div', 'c99-lt-key'));
            for (const z of used) key.appendChild(el('span', 'z-' + z, zoneName(z, result.teamId)));
        }
        return wrap;
    }
    /**
     * Another division of your country that season (the Living world plays
     * only yours): the table drawn for it (drawnTable), the one the next
     * season's continental places, promotions and relegations come from.
     */
    function divisionTable(state, index, result, tier) {
        const mine = result.comps.find(c => c.key === 'league');
        if (mine && Number(mine.tier) === tier) return mine;
        const table = drawnTable(state, divisionsAt(state, result.country, index), index, result.country, tier);
        return table.length ? { key: 'league', tier, table, other: true } : null;
    }
    // The divisions of a country the game has, top first
    function countryTiers(country) {
        const tiers = [];
        for (let t = 1; gameData.leagues[country + ':' + t]; t++) tiers.push(t);
        return tiers;
    }
    /**
     * The table's title: the league's trophy and name, and, where the country
     * has more than one division, a menu of them with their trophies (yours
     * marked) to see the others' tables that season.
     */
    let tableTier = null;    // The division picked in the menu (null: yours)
    let tableArgs = null;    // What the table box was last drawn with, to draw it again for another division
    let tableScrollTo = -1;  // Your club's row, to scroll to once the box has its height
    function leaguePicker(state, result, comp) {
        const nat = state.player.nationality || {};
        const own = Number((result.comps.find(c => c.key === 'league') || {}).tier) || 0;
        const logo = (tier) => {
            const img = picture(trophyImage('league', result.teamId, tier, nat.confederation), '');
            const box = el('span', 'c99-lt-trophy');
            if (img) box.appendChild(img);
            return box;
        };
        const name = (tier) => trophyName('league', result.teamId, tier, nat.confederation);
        const tiers = countryTiers(result.country);
        const wrap = el('div', 'c99-lt-league');
        if (tiers.length < 2) {
            wrap.appendChild(logo(comp.tier));
            wrap.appendChild(el('b', '', name(comp.tier)));
            return wrap;
        }
        const button = wrap.appendChild(el('button', 'c99-lt-pickbtn'));
        button.type = 'button';
        button.setAttribute('aria-haspopup', 'listbox');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', 'League: ' + name(comp.tier) + '. Pick another division');
        button.appendChild(logo(comp.tier));
        button.appendChild(el('b', '', name(comp.tier)));
        button.insertAdjacentHTML('beforeend', icon('chevron'));
        const menu = wrap.appendChild(el('div', 'c99-lt-menu'));
        menu.setAttribute('role', 'listbox');
        menu.hidden = true;
        const close = () => {
            menu.hidden = true;
            button.setAttribute('aria-expanded', 'false');
            document.removeEventListener('pointerdown', outside, true);
        };
        const outside = (e) => { if (!wrap.contains(e.target)) close(); };
        button.addEventListener('click', () => {
            if (!menu.hidden) return close();
            menu.hidden = false;
            button.setAttribute('aria-expanded', 'true');
            document.addEventListener('pointerdown', outside, true);
            const current = menu.querySelector('[aria-selected="true"]');
            if (current) current.focus();
        });
        wrap.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !menu.hidden) {
                close();
                button.focus();
                e.stopPropagation();
            }
        });
        for (const tier of tiers) {
            const option = menu.appendChild(el('button', 'c99-lt-option'));
            option.type = 'button';
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', String(tier === comp.tier));
            option.appendChild(logo(tier));
            const text = option.appendChild(el('span'));
            text.appendChild(el('b', '', name(tier)));
            text.appendChild(el('small', '', tier === own ? 'Your league' : 'Division ' + tier));
            option.addEventListener('click', () => {
                close();
                tableTier = tier === own ? null : tier;
                if (tableArgs) renderLeagueTable(...tableArgs);
                const again = tableElement && tableElement.querySelector('.c99-lt-pickbtn');
                if (again) again.focus();
            });
        }
        return wrap;
    }
    // The table box: the season's competition and age, the table, and a word when there's none
    let tableElement = null;
    function renderLeagueTable(state, result, pick, count, ticks) {
        tableArgs = [state, result, pick, count, null];
        if (!tableElement) {
            // (a div: the Living world box finds the game card as the page's first section)
            tableElement = el('div', 'c99-world c99-table-box c99-own');
            tableElement.id = 'copero99-table';
            tableElement.setAttribute('role', 'region');
            tableElement.setAttribute('aria-label', 'League table');
        }
        tableElement.textContent = '';
        const head = tableElement.appendChild(el('div', 'c99-world-head'));
        const own = result && result.comps.find(c => c.key === 'league');
        const comp = own && tableTier && tableTier !== Number(own.tier) ? divisionTable(state, pick, result, tableTier) || own : own;
        head.appendChild(comp ? leaguePicker(state, result, comp) : el('b', '', 'League table'));
        // Your place (the season picked in the Living world box above, whose arrows and menu move this table too)
        // and the season in words under it
        if (comp && comp === own && !ticks) {
            head.appendChild(standingTile(state, result, comp, pick, () => openPlaceHistory(state)));
            tableElement.appendChild(leagueSummary(state, result, comp));
        }
        const table = result && comp ? standingsView(state, result, comp === own ? ticks : null, comp) : null;
        tableScrollTo = comp ? Math.max(0, comp.table.indexOf(result.teamId)) : -1;
        tableElement.appendChild(table || el('div', 'c99-world-hint', !count ? 'Your league’s table shows here after your first season.'
            : result === undefined ? 'Working out the results…' : 'No table this season: the club isn’t in the game’s club list.'));
    }
    // Wide screens: the table stands under the panel, level with the Living world box (under the curve chart when that's
    // there too); otherwise it follows the box, as wide as the game
    function placeLeagueTable(floating, left, width, top) {
        const box = tableElement;
        const world = worldElement;
        if (!box) return;
        if (!world || !world.isConnected || !world.firstChild) {
            box.remove();
            return;
        }
        const set = (key, value) => { if (box.style[key] !== value) box.style[key] = value; };
        box.classList.toggle('floating', floating);
        if (!floating) {
            if (world.nextElementSibling !== box) world.after(box);
            set('left', '');
            set('top', '');
            set('width', '');
            set('maxHeight', '');
            tableScrollTo = -1;
            return;
        }
        if (box.parentNode !== document.body) document.body.appendChild(box);
        set('left', Math.round(left + window.scrollX) + 'px');
        set('top', Math.round(top + window.scrollY) + 'px');
        set('width', width + 'px');
        // As tall as the Living world box reaches (the rest of the table scrolls), and your club's row in sight
        set('maxHeight', Math.max(TABLE_MIN_HEIGHT, Math.round(world.getBoundingClientRect().bottom - top)) + 'px');
        const scroller = tableScrollTo >= 0 && box.querySelector('.c99-lt-table');
        if (scroller && scroller.clientHeight) {
            const row = tableScrollTo * (TABLE_ROW + TABLE_GAP);
            scroller.scrollTop = Math.max(0, row - (scroller.clientHeight - TABLE_ROW) / 2);
            tableScrollTo = -1;
        }
    }
