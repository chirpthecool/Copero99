// Loads the built userscript in jsdom on a fake Copero career page, with Copero's real game file.
// boot({ script, state, store, random, matchMedia }) -> { win, page, T, store, writes, wait, dom }
//   page.state is the career React would show; T is what the script hands its test hook (window.__copero99Test).
// career(options) -> a plain career state to start from.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const SCRIPT = process.env.SCRIPT || path.join(__dirname, '..', 'dist', 'copero99.user.js');
let GAME = null; // set by ready()

// Call once before boot(): reads (or downloads) Copero's game file
async function ready() {
    if (GAME === null) GAME = await require('./game').gameFile();
}

// Copero's leagues (each with its teams) as the career screen gets them in its `catalog` prop
function leagues() {
    for (const m of GAME.matchAll(/JSON\.parse\(`/g)) {
        const start = m.index + m[0].length;
        if (GAME.slice(start, start + 7) !== '[{"id":') continue;
        try {
            const list = JSON.parse(GAME.slice(start, GAME.indexOf('`)', start)));
            if (Array.isArray(list) && list[0] && Array.isArray(list[0].teams)) return list;
        } catch (e) { /* not this block */ }
    }
    return [];
}

function boot(opts = {}) {
    if (GAME === null) throw new Error('await ready() before boot()');
    const store = opts.store || {};
    const writes = {};
    const dom = new JSDOM('<!doctype html><html class="dark"><body><div id="root"><main><div data-career-phase="career"><div class="relative"><section><div></div></section></div></div></main></div></body></html>',
        { runScripts: 'outside-only', url: 'https://copero.com.ar/juegos/simulador-carrera', pretendToBeVisual: true });
    const win = dom.window;
    win.localStorage.clear(); // jsdom shares one localStorage per origin between pages in a process
    win.GM_getValue = (k) => (k in store ? JSON.parse(store[k]) : undefined);
    win.GM_setValue = (k, v) => { store[k] = JSON.stringify(v); writes[k] = (writes[k] || 0) + 1; };
    win.performance.getEntriesByType = () => [{ name: 'https://copero.com.ar/assets/CareerSimulatorPage-X.js' }];
    // Crest pictures can't be read here (no canvas): only the game file is served
    win.fetch = async (url) => (/CareerSimulatorPage/.test(String(url)) ? { text: async () => GAME, ok: true } : { ok: false, status: 404 });
    // (opts.matchMedia: the screen to pretend, e.g. a touch screen; else every media query is false)
    win.matchMedia = opts.matchMedia || win.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    let T = null;
    win.__copero99Test = (api) => { T = api; };
    const page = { state: opts.state || null, dispatched: 0 };
    const hook = {
        memoizedState: null,
        queue: { get lastRenderedState() { return page.state; }, dispatch(fn) { page.state = typeof fn === 'function' ? fn(page.state) : fn; page.dispatched++; } },
        next: null
    };
    const el = win.document.querySelector('[data-career-phase]');
    // The career screen's child component carries Copero's catalog (its club objects, which the Living world edits) and texts
    const screen = { memoizedProps: { catalog: { competitions: leagues() } }, child: null, sibling: null };
    el.__reactFiber$test = { memoizedState: hook, memoizedProps: {}, return: null, child: screen };
    if (opts.random) win.Math.random = opts.random; // the script's own dice, seeded for repeatable runs
    win.eval(fs.readFileSync(opts.script || SCRIPT, 'utf8'));
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    return { win, page, T, store, writes, wait, dom };
}

// A plain career state: age, OVR, club, seasons played (2 a decision), the decision on screen
function career(o = {}) {
    const seasons = [];
    const n = o.seasons !== undefined ? o.seasons : Math.max(0, (o.age || 30) - 16);
    for (let i = 0; i < n; i++) {
        const age = (o.age || 30) - n + i;
        seasons.push({ id: 's' + i, age, overall: o.ovr || 80, teamId: o.club || 'real-madrid', periodIndex: Math.floor(i / 2), suspended: false,
            stats: { appearances: 40, goals: 20, assists: 8, cleanSheets: 0, goalsConceded: 0 }, trophies: [], awards: [], marketValue: 1e7, role: 'starter' });
    }
    return {
        seed: o.seed || 'career-test-1', mode: o.mode || 'normal', step: o.step || Math.ceil(n / 2) + 1, phase: o.phase || 'career',
        player: { age: o.age || 30, overall: o.ovr || 80, position: o.position || 'ST', lastName: 'Tester', preferredNumber: 9, marketValue: 1e7, developmentProfile: 'normal',
            nationality: { name_en: 'Spain', iso_alpha2: 'ES', fifa_code: 'ESP', confederation: 'UEFA', international_reputation: 4, continental_reputation: 4, fifa_reputation: 4, flag_url: '' } },
        seasons, nationalTeamPeriods: [], totals: { appearances: 0, goals: 0, assists: 0, trophies: 0, awards: 0 }, log: o.log || [], rngState: 12345,
        currentTeamId: o.club || 'real-madrid', contractTeam: o.club || 'real-madrid', teamTierOverrides: {}, upcomingNationalTournaments: [],
        currentEvent: o.event || null, activeLoan: null
    };
}

// A tiny test counter: ok(condition, name, extra); done() prints the result and exits (1 on a failure)
function checks() {
    let pass = 0, fail = 0;
    const ok = (cond, name, extra) => {
        if (cond) pass++;
        else { fail++; console.log('FAIL', name, extra !== undefined ? JSON.stringify(extra) : ''); }
    };
    const done = () => {
        console.log(pass + ' passed, ' + fail + ' failed');
        process.exit(fail ? 1 : 0);
    };
    return { ok, done };
}

module.exports = { ready, boot, career, checks };
