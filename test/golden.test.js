// Snapshot test: plays scripted careers through the built script and compares everything it produces (the career it
// leaves for Copero, its own saved data, the Living world box and the panel's text) with test/golden/*.json.
// Refactors must leave these identical. After a change that is meant to alter behaviour, re-record them:
//   node test/golden.test.js --record
const fs = require('fs');
const path = require('path');
const { ready, boot, career, checks } = require('./boot');

const RECORD = process.argv.includes('--record');
const DIR = path.join(__dirname, 'golden');
const STEPS = 12;

// A small seeded random number generator (the same numbers on every run)
function rng(seed) {
    let h = 2166136261;
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => {
        h += 0x6D2B79F5;
        let t = h;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const SCENARIOS = [
    { name: 'boost-striker', pick: 'boost', club: 'arsenal', position: 'ST', mode: 'normal' },
    { name: 'boost-keeper', pick: 'boost', club: 'celtic', position: 'GK', mode: 'long' },
    { name: 'boost-late', pick: 'boost', club: 'getafe', position: 'CAM', mode: 'express', age: 28, ovr: 82 },
    { name: 'sandbox-99', pick: 'sandbox', config: { forceOVR99: true, extraOffer: true, offerQuality: 1 }, club: 'boca-juniors', position: 'RW', mode: 'normal' },
    { name: 'sandbox-curve', pick: 'sandbox', config: { forceOVR99: false, preventInjuries: true, preventSuspensions: true, luckyEvents: true, realRetire: true }, club: 'porto', position: 'CB', mode: 'long', age: 26, ovr: 78 },
    { name: 'vanilla', pick: 'vanilla', club: 'barcelona', position: 'LW', mode: 'normal' },
    { name: 'unpicked', pick: null, club: 'sevilla', position: 'CM', mode: 'normal', age: 18, ovr: 60 }
];

const POSITIONS_GOALS = { ST: 0.6, RW: 0.4, LW: 0.4, CAM: 0.3, CM: 0.12, CB: 0.05, GK: 0 };
const TROPHIES = ['league', 'cup', 'continental_primary', 'continental_secondary'];

// The decision Copero would show at a step: a transfer window, a loan offer, an injury or a career event
function decision(state, r, step) {
    const clubs = Object.keys(T.gameData.teams).filter(id => T.gameData.teams[id].tier === 1);
    const club = () => clubs[Math.floor(r() * clubs.length)];
    const kind = ['transfer', 'transfer', 'loan', 'injury', 'event', 'transfer'][step % 6];
    const id = 'ev-' + step;
    if (kind === 'loan' && state.player.age < 25) {
        return { id, type: 'loan_offer', options: [{ id: id + '-a', type: 'join_loan', teamId: club() }, { id: id + '-b', type: 'join_loan', teamId: club() }] };
    }
    if (kind === 'injury') {
        return { id, type: 'career_event', eventKey: 'injury', injuryType: 'hamstring', options: [{ id: id + '-c', type: 'career_choice', eventKey: 'injury', optionKey: 'continue' }] };
    }
    if (kind === 'event') {
        return { id, type: 'career_event', eventKey: 'training_extra', variantKey: 'v1',
            options: [{ id: id + '-y', type: 'career_choice', eventKey: 'training_extra', optionKey: 'accept' }, { id: id + '-n', type: 'career_choice', eventKey: 'training_extra', optionKey: 'decline' }] };
    }
    return { id, type: 'transfer', options: [{ id: id + '-1', type: 'join_club', teamId: club() }, { id: id + '-2', type: 'join_club', teamId: club() }, { id: id + '-s', type: 'stay', teamId: state.currentTeamId }] };
}

// Copero plays the stretch after a choice: new seasons, a development step, trophies, log entries
function play(prev, option, r) {
    const s = JSON.parse(JSON.stringify(prev));
    const per = { long: 1, normal: 2, express: 3 }[s.mode] || 2;
    if (option.type === 'retire') {
        s.phase = 'summary';
        s.currentEvent = null;
        return s;
    }
    if (option.type === 'join_club' && option.teamId) {
        s.log.push({ type: 'transfer', age: s.player.age, payload: { teamId: option.teamId, eventType: prev.currentEvent.type } });
        s.currentTeamId = option.teamId;
        s.contractTeam = option.teamId;
    } else if (option.type === 'stay') {
        s.log.push({ type: 'stayed', age: s.player.age, payload: { teamId: s.currentTeamId, eventType: prev.currentEvent.type } });
    } else if (option.type === 'career_choice') {
        s.log.push({ type: 'career_event_selected', age: s.player.age, payload: { eventType: 'career_event', teamId: s.currentTeamId, eventKey: option.eventKey, optionKey: option.optionKey } });
        if (option.optionKey === 'continue') s.player.overall -= 3;
    }
    const period = s.seasons.length ? s.seasons[s.seasons.length - 1].periodIndex + 1 : 0;
    for (let k = 0; k < per && s.player.age < 40; k++) {
        const games = 5 + Math.floor(r() * 46);
        const rate = POSITIONS_GOALS[s.player.position] || 0.1;
        const season = {
            id: 's' + s.seasons.length, age: s.player.age, overall: s.player.overall, teamId: s.currentTeamId, periodIndex: period,
            competitionTier: (T.gameData.teams[s.currentTeamId] || {}).tier || 1, suspended: r() < 0.03,
            stats: { appearances: games, goals: Math.round(games * rate * (0.5 + r())), assists: Math.round(games * 0.15 * r()),
                cleanSheets: s.player.position === 'GK' ? Math.round(games * 0.35) : 0, goalsConceded: s.player.position === 'GK' ? Math.round(games * 1.1) : 0 },
            trophies: TROPHIES.filter(() => r() < 0.18), awards: [], marketValue: 1e6 * s.player.overall, role: 'starter'
        };
        if (season.suspended) { season.stats.appearances = 0; season.trophies = []; }
        s.seasons.push(season);
        s.log.push({ type: 'season_completed', age: s.player.age, payload: { teamId: s.currentTeamId, trophies: season.trophies } });
        const dev = s.player.age < 24 ? 1 + Math.floor(r() * 6) : s.player.age < 30 ? Math.floor(r() * 3) - 1 : -1 - Math.floor(r() * 3);
        s.player.overall = Math.max(40, Math.min(99, s.player.overall + dev));
        s.player.age++;
    }
    s.totals = {
        appearances: s.seasons.reduce((a, x) => a + x.stats.appearances, 0), goals: s.seasons.reduce((a, x) => a + x.stats.goals, 0),
        assists: s.seasons.reduce((a, x) => a + x.stats.assists, 0), trophies: s.seasons.reduce((a, x) => a + x.trophies.length, 0),
        awards: s.seasons.reduce((a, x) => a + x.awards.length, 0)
    };
    s.step++;
    s.rngState = 1 + Math.floor(r() * 4294967290);
    if (s.player.age >= 40) { s.phase = 'summary'; s.currentEvent = null; }
    return s;
}

// What the script produced, without things that change from run to run
function snapshot(h) {
    const doc = h.win.document;
    const text = (sel) => { const n = doc.querySelector(sel); return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; };
    const store = {};
    for (const [k, v] of Object.entries(h.store)) store[k] = JSON.parse(v);
    if (store.copero99_hof) store.copero99_hof.forEach(e => { delete e.savedAt; });
    return {
        state: h.page.state,
        store,
        world: text('#copero99-world'),
        status: text('#copero99-menu .head'),
        career: text('#copero99-menu [data-panel="ovr"]') || text('#copero99-mode-area'),
        cards: [...doc.querySelectorAll('.c99-card-role, .c99-card-rep, .c99-tag')].map(n => n.textContent.trim())
    };
}

let T = null;
(async () => {
    await ready();
    const { ok, done } = checks();
    fs.mkdirSync(DIR, { recursive: true });
    for (const sc of SCENARIOS) {
        const r = rng(sc.name);
        const seed = 'golden-' + sc.name;
        const store = { copero99_ui: JSON.stringify({ tab: 'ovr', theme: 'copero', themePicked: true, font: 'default' }) };
        if (sc.config) store.copero99_config = JSON.stringify({ configVersion: 6, ...sc.config });
        const start = career({ seed, club: sc.club, position: sc.position, mode: sc.mode, age: sc.age || 16, ovr: sc.ovr || 50, seasons: 0 });
        const h = boot({ state: start, store, random: rng(sc.name + ':random') });
        T = h.T;
        await h.wait(1500);
        if (sc.pick) {
            const b = h.win.document.querySelector('[data-pick="' + sc.pick + '"]');
            if (b) b.click();
            await h.wait(700);
        }
        const steps = [];
        for (let i = 0; i < STEPS && h.page.state.phase !== 'summary'; i++) {
            const s = h.page.state;
            s.currentEvent = decision(s, r, i);
            h.page.state = { ...s };
            await h.wait(700);
            const ev = h.page.state.currentEvent;
            const options = (ev && ev.options) || [];
            const pick = Math.floor(r() * options.length);
            // The cards as Copero draws them; like React, a card's click reads its props when it happens, and Copero
            // works the next career out inside that click from the option (and clubs) as they are at that moment
            const doc = h.win.document;
            let grid = doc.querySelector('.golden-grid');
            if (!grid) {
                grid = doc.createElement('div');
                grid.className = 'grid golden-grid lg:grid-cols-4';
                doc.querySelector('[data-career-phase] section > div').appendChild(grid);
                grid.addEventListener('click', (e) => {
                    const b = e.target.closest('button');
                    if (b && b.__reactProps$g) b.__reactProps$g.onClick();
                });
            }
            grid.textContent = '';
            let next = null;
            options.forEach((o) => {
                const b = grid.appendChild(doc.createElement('button'));
                b.__reactProps$g = { onClick: () => { next = play(h.page.state, JSON.parse(JSON.stringify(o)), r); } };
            });
            if (grid.children[pick]) grid.children[pick].click();
            // The Retire card flips over to ask how to go: take the first way
            if (!next) {
                const way = doc.querySelector('#copero99-flip .c99-flip-way');
                if (way) way.click();
            }
            if (!next) next = play(h.page.state, options[pick] || { type: 'stay' }, r);
            h.page.state = next;
            await h.wait(1200);
            steps.push(JSON.parse(JSON.stringify(snapshot(h))));
        }
        // At the end: the league table, the last season's sheet and the Ballon d'Or sheet, as text
        const doc = h.win.document;
        const table = doc.querySelector('#copero99-table');
        const sheets = [];
        const last = h.page.state.seasons[h.page.state.seasons.length - 1];
        for (const open of [() => last && T.openSeasonSheet(h.page.state, Number(last.periodIndex)), () => T.openBallonSheet(h.page.state)]) {
            open();
            const modal = doc.querySelector('#copero99-modal');
            sheets.push(modal ? modal.textContent : '');
            if (modal) modal.remove();
        }
        steps.push({ table: table ? table.textContent : '', sheets });
        const file = path.join(DIR, sc.name + '.json');
        const got = JSON.stringify(steps, null, 1);
        if (RECORD) {
            fs.writeFileSync(file, got);
            console.log('recorded', sc.name, steps.length, 'steps');
            continue;
        }
        // (git on Windows may check the files out with CRLF line endings)
        const want = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
        if (want === got) { ok(true); continue; }
        // Point at the first difference
        const a = want ? JSON.parse(want) : [], b = JSON.parse(got);
        const first = (x, y, at) => {
            if (JSON.stringify(x) === JSON.stringify(y)) return null;
            if (x && y && typeof x === 'object' && typeof y === 'object') {
                for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const d = first(x[k], y[k], at + '.' + k); if (d) return d; }
            }
            // Long texts: from just before where they part
            if (typeof x === 'string' && typeof y === 'string') {
                let i = 0;
                while (x[i] === y[i]) i++;
                return at + ' @' + i + ': ' + JSON.stringify(x.slice(Math.max(0, i - 40), i + 160)) + ' → ' + JSON.stringify(y.slice(Math.max(0, i - 40), i + 160));
            }
            return at + ': ' + JSON.stringify(x === undefined ? null : x).slice(0, 200) + ' → ' + JSON.stringify(y === undefined ? null : y).slice(0, 200);
        };
        ok(false, sc.name, first(a, b, 'step'));
    }
    done();
})();
