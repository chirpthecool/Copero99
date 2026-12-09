    // ========================================================================
    // Settings, their limits and saving them (Tampermonkey storage)
    // ========================================================================

    // Every setting: its default, the [min, max] a number is kept in, and `meta` for a switch that is not part of a career
    // style (changing it keeps the preset as is). A true/false default makes it a switch. The order is the saved order.
    const SETTINGS = {
        preset: { value: 'realistic' },                 // 'god' | 'realistic' | 'prodigy' | 'lateBloomer' | 'ironman' | 'custom'
        notifications: { value: true, meta: true },     // Small popups (injury blocked, new season OVR, ...)

        // Boost (default): the game still rolls OVR, the script scales its changes
        boostTier: { value: 'talented' },               // Boost level (BOOST_TIERS): sets the ranges the numbers below are rolled from
        boostGrowth: { value: 125, range: [100, 300] }, // Game's OVR gains are multiplied by this % (100 = normal)
        boostDecline: { value: 75, range: [0, 100] },   // % of the game's OVR drops you still take (100 = normal)
        boostStart: { value: 11, range: [-3, 35] },     // One-time OVR bonus when a new career starts (the game starts everyone at 50)
        boostCap: { value: 89, range: [75, 99] },       // Potential: gains are boosted up to this OVR...
        boostAbove: { value: 25, range: [0, 100] },     // ...and only this % of the game's gain counts past it (until the peak age)
        // Peak age: the boost steers the OVR to the potential by this age, then growth stops at the potential
        // (16 is the first season, so the earliest a player can reach their best is 17)
        boostPeak: { value: 23, range: [17, 29] },
        boostStyle: { value: 'standard' },              // Career style rolled with the boost (BOOST_STYLES): at which ages the boost helps most
        boostPerks: { value: [] },                      // Perks rolled with the boost (PERKS), e.g. 'bigClub' (the academy offer comes from three of the biggest clubs)
        boostSwing: { value: 15, range: [0, 30] },      // Each season the growth boost (and the share of drops taken) swings up to this % either way (no slider)
        boostGoals: { value: 0, range: [-30, 40] },     // Playing traits (STAT_TRAITS): % more (or fewer, below 0) goals than Copero gives each season...
        boostAssists: { value: 0, range: [-30, 40] },   // ...assists...
        boostApps: { value: 0, range: [-30, 25] },      // ...and games (goals and assists follow the games); 0 = none
        boostRole: { value: '' },                       // Role trait (ROLE_TRAITS): one step up or down the squad at a new club or a settled one; '' = none
        boostCharacter: { value: {} },                  // Character traits (CHARACTER): key -> amount, + good side, - bad side

        // Sandbox
        forceOVR99: { value: false, meta: true },       // Always 99: OVR is always forced to 99 (else the planned curve)
        peakOverall: { value: 99, range: [40, 99] },    // Maximum OVR at career peak
        peakAge: { value: 28, range: [16, 40] },        // Peak age
        growthPerYear: { value: 4, range: [1, 10] },    // Points gained per year on the way up to the peak
        declineStartAge: { value: 31, range: [25, 40] },// Age at which decline begins
        declinePerYear: { value: 2, range: [1, 10] },   // Points lost per year after the decline starts
        minOverall: { value: 40, range: [40, 99] },     // OVR never drops below this (floor)
        variance: { value: 0, range: [0, 5] },          // Random +/- swing per season (0 = off)
        varianceSeed: { value: 1 },                     // Changes the variance pattern ("reroll"; 0..SEED_MAX)
        useCustomCurve: { value: false },               // Use the hand-made age -> OVR table instead of the formula
        customCurve: { value: null },                   // 30 values (ages 16..45); filled automatically when null
        preventInjuries: { value: false, meta: true },  // Cancel injuries (off by default: it keeps a career out of the Hall of Fame)
        preventSuspensions: { value: false, meta: true },// Cancel suspensions
        forceQualify: { value: false, meta: true },     // Your country always qualifies for national tournaments
        luckyEvents: { value: false, meta: true },      // Every risky choice in Copero's events turns out well
        extraOffer: { value: false, meta: true },       // A third club offer at transfer time (4 cards with Stay)
        offerQuality: { value: 0, range: [-2, 2] },     // -2..+2 levels of club reputation for your offers (0 = the game's own)
        realRetire: { value: false, meta: true },       // Boost's end of a career (playing on past your body costs, the end only forced in extremes)
        sandboxPerks: { value: [] },                    // Sandbox modifiers: Boost perks picked by hand (SANDBOX_PERKS)...
        sandboxGoals: { value: 0, range: [-30, 40] },   // ...playing traits (as boostGoals / boostAssists / boostApps)...
        sandboxAssists: { value: 0, range: [-30, 40] },
        sandboxApps: { value: 0, range: [-30, 25] },
        sandboxRole: { value: '' },                     // ...and a role trait (ROLE_TRAITS)
        configVersion: { value: 6 },                    // 6 = the settings of 1.0.0, the first public release (raise it when saved settings need upgrading)
        locks: { value: [] }                            // Switch values: [{ path, value }] kept fixed while Sandbox is on
    };
    const settingKeys = (test) => Object.keys(SETTINGS).filter(key => test(SETTINGS[key]));
    const DEFAULT_CONFIG = Object.fromEntries(Object.entries(SETTINGS).map(([key, s]) => [key, s.value]));
    // Allowed ranges for the numeric settings [min, max]
    const LIMITS = Object.fromEntries(settingKeys(s => s.range).map(key => [key, SETTINGS[key].range]));
    const BOOLEAN_KEYS = settingKeys(s => typeof s.value === 'boolean');
    const META_KEYS = settingKeys(s => s.meta);
    const SEED_MAX = 1000000000;
    const CURVE_MIN_AGE = 16;
    const CURVE_MAX_AGE = 45;
    const CURVE_AGES = CURVE_MAX_AGE - CURVE_MIN_AGE + 1; // 30
    const COPERO_END_AGE = 40; // Copero ends a career here (the script plays on past it)
    const CURVE_MIN_OVR = 40;
    const CURVE_MAX_OVR = 99;
    const MAX_HISTORY = 100;
    const MAX_LOCKS = 20;
    const FORBIDDEN_SEGMENTS = ['__proto__', 'constructor', 'prototype'];
    const MAX_HOF = 50;
    let config = { ...DEFAULT_CONFIG };
    // The career on screen: its counters (they start over with every career) and the mode picked for it (null until
    // you pick Boost, Sandbox or Vanilla; then it's locked in for that career). For the Hall of Fame: `cheats`
    // lists the cheats used in it, `rolled` is the boost as rolled (a changed boost doesn't count), `rerolled` is set
    // by the one free Reroll, `peeked` by opening Adjust this boost (it shows the hidden potential and peak age; from then on
    // rerolls are unlimited). `seasonsSeen`: seasons already looked at for the Ballon d'Or and season OVRs (each is handled
    // once); `banSeen`: the last suspension the club has decided about (see banRelease); `loanGrew`: the stay (1 = the first)
    // whose gamble grew the potential, so the club doesn't let you go at the next loan offer (see releaseReason)
    const stats = { seed: '', picked: null, injuries: 0, suspensions: 0, loans: 0, cheats: [], rolled: null, rerolled: false, peeked: false, seasonsSeen: 0, retireTold: 0, banSeen: '', loanGrew: 0, farewell: 0, farewellWay: '', offered: {}, renewal: null,
        positionMove: null, positionsAsked: 0, positionsDrifted: 0, positionHome: '', positionChanged: null };
    // The ways a career can be played: Boost (rolled talent), Sandbox, Vanilla (Copero exactly as it is)
    const PICKS = ['boost', 'sandbox', 'vanilla'];
    // Season history: [{ age, gameOvr, ovr }]
    let history = [];
    // Finished careers, oldest first (see buildHofEntry)
    let hof = [];
    // Surprise boost memory: the OVR the script last left in this career ({ seed, ovr })
    let boostMemo = null;
    // UI state remembered between sessions (not whether the panel is open), plus the page's theme and font
    let ui = { tab: 'ovr', open: false, theme: 'club', themePicked: false, font: 'copero' };
    // Field lock helpers

    /**
     * A lock path is dot-separated names/indexes, e.g. "player.marketValue"
     * or "seasons.0.overall". Prototype-related names are never allowed.
     */
    function isValidPath(path) {
        if (typeof path !== 'string' || path.length === 0 || path.length > 120) return false;
        if (!/^[A-Za-z_$][\w$]*(\.[\w$]+)*$/.test(path)) return false;
        return path.split('.').every(segment => FORBIDDEN_SEGMENTS.indexOf(segment) === -1);
    }
    // The player's OVR is set by the OVR modes (Boost / Sandbox), so it can't be switched
    const canSwitch = (path) => path !== 'player.overall';
    function sanitizeLocks(raw) {
        const out = [];
        if (!Array.isArray(raw)) return out;
        const seen = new Set();
        for (const item of raw) {
            if (!item || typeof item !== 'object') continue;
            const path = typeof item.path === 'string' ? item.path.trim() : '';
            if (!isValidPath(path) || !canSwitch(path) || seen.has(path)) continue;
            const value = item.value;
            const type = typeof value;
            if (type === 'number' && !Number.isFinite(value)) continue;
            if (type === 'string' && value.length > 200) continue;
            if (type !== 'number' && type !== 'boolean' && type !== 'string') continue;
            seen.add(path);
            out.push({ path: path, value: value });
            if (out.length >= MAX_LOCKS) break;
        }
        return out;
    }
    // Storage helpers (Tampermonkey storage, falling back to localStorage)

    function storeGet(key) {
        try {
            let value;
            if (typeof GM_getValue === 'function') {
                value = GM_getValue(key);
            } else {
                const raw = localStorage.getItem(key);
                value = raw ? JSON.parse(raw) : null;
            }
            if (typeof value === 'string') value = JSON.parse(value);
            return value === undefined ? null : value;
        } catch (e) {
            console.warn('[99] error reading "' + key + '":', e);
            return null;
        }
    }
    // What each key last held when written, so a save that changes nothing isn't sent: a userscript manager
    // keeps all of a script's values together, so every save costs more the bigger they are
    const stored = {};
    function storeSet(key, value) {
        try {
            const text = JSON.stringify(value);
            if (stored[key] === text) return;
            stored[key] = text;
            if (typeof GM_setValue === 'function') {
                GM_setValue(key, value);
            } else {
                localStorage.setItem(key, JSON.stringify(value));
            }
        } catch (e) {
            console.warn('[99] error saving "' + key + '":', e);
        }
    }
    /**
     * Takes any (possibly broken or outdated) config object and returns a
     * valid one: unknown keys dropped, missing keys defaulted, numbers clamped.
     */
    function sanitizeConfig(raw) {
        const src = raw && typeof raw === 'object' ? raw : {};
        const out = {};
        for (const key of Object.keys(DEFAULT_CONFIG)) {
            out[key] = key in src ? src[key] : DEFAULT_CONFIG[key];
        }
        for (const key of Object.keys(LIMITS)) {
            let value = Number(out[key]);
            if (!Number.isFinite(value)) value = DEFAULT_CONFIG[key];
            out[key] = clamp(Math.round(value), LIMITS[key][0], LIMITS[key][1]);
        }
        let seed = Number(out.varianceSeed);
        if (!Number.isFinite(seed)) seed = DEFAULT_CONFIG.varianceSeed;
        out.varianceSeed = clamp(Math.floor(seed), 0, SEED_MAX);

        for (const key of BOOLEAN_KEYS) {
            out[key] = !!out[key];
        }
        // Custom curve: one number per age; anything invalid or missing (a save from before ages 41-45) comes from the formula
        const formula = buildCurve(out);
        const typed = Array.isArray(out.customCurve) ? out.customCurve : [];
        out.customCurve = formula.map((f, i) => {
            const n = typed[i] === null || typed[i] === undefined || typed[i] === '' ? NaN : Number(typed[i]);
            return Number.isFinite(n) ? clamp(Math.round(n), CURVE_MIN_OVR, CURVE_MAX_OVR) : f;
        });

        out.locks = sanitizeLocks(out.locks);
        if (!Object.prototype.hasOwnProperty.call(BOOST_STYLES, out.boostStyle)) out.boostStyle = 'standard';
        if (!Object.prototype.hasOwnProperty.call(BOOST_TIERS, out.boostTier)) out.boostTier = DEFAULT_CONFIG.boostTier;
        if (!Object.prototype.hasOwnProperty.call(ROLE_TRAITS, out.boostRole)) out.boostRole = '';
        if (!Object.prototype.hasOwnProperty.call(ROLE_TRAITS, out.sandboxRole)) out.sandboxRole = '';
        const picks = Array.isArray(out.sandboxPerks) ? out.sandboxPerks : [];
        out.sandboxPerks = SANDBOX_PERKS.filter(key => picks.indexOf(key) >= 0);
        // Known perks only, each once, in the list's order
        const perks = Array.isArray(out.boostPerks) ? out.boostPerks : [];
        out.boostPerks = Object.keys(PERKS).filter(key => perks.indexOf(key) >= 0);
        const mind = out.boostCharacter && typeof out.boostCharacter === 'object' ? out.boostCharacter : {};
        out.boostCharacter = Object.fromEntries(Object.keys(CHARACTER).filter(key => Number(mind[key])).map(key => [key, clamp(Math.round(Number(mind[key])), -100, 100)]));
        out.configVersion = Number(out.configVersion) || DEFAULT_CONFIG.configVersion;

        if (!Object.prototype.hasOwnProperty.call(PRESETS, out.preset)) {
            out.preset = 'custom';
        }
        return out;
    }
    function loadConfig() {
        const saved = storeGet('copero99_config');
        config = sanitizeConfig(saved);
        if (saved && typeof saved === 'object' && (Number(saved.configVersion) || 0) < DEFAULT_CONFIG.configVersion) {
            config.configVersion = DEFAULT_CONFIG.configVersion;
            saveConfig();
        }
    }
    function saveConfig() {
        storeSet('copero99_config', config);
    }
    function loadStats() {
        const saved = storeGet('copero99_stats');
        if (saved && typeof saved === 'object') {
            stats.seed = typeof saved.seed === 'string' ? saved.seed : '';
            stats.picked = PICKS.indexOf(saved.picked) >= 0 ? saved.picked : null;
            stats.injuries = Math.max(0, Math.floor(Number(saved.injuries)) || 0);
            stats.suspensions = Math.max(0, Math.floor(Number(saved.suspensions)) || 0);
            stats.loans = Math.max(0, Math.floor(Number(saved.loans)) || 0);
            stats.cheats = Array.isArray(saved.cheats) ? saved.cheats.filter(name => typeof name === 'string') : [];
            stats.rerolled = !!saved.rerolled;
            stats.peeked = !!saved.peeked;
            // The end-of-career stage already told (0-3)
            stats.retireTold = clamp(Math.floor(Number(saved.retireTold)) || 0, 0, 3);
            stats.farewell = Math.max(0, Math.floor(Number(saved.farewell)) || 0);
            stats.farewellWay = ['last', 'farewell', 'home'].indexOf(saved.farewellWay) >= 0 ? saved.farewellWay : '';
            stats.banSeen = typeof saved.banSeen === 'string' ? saved.banSeen : '';
            stats.loanGrew = Math.max(0, Math.floor(Number(saved.loanGrew)) || 0);
            // A new contract signed by turning a release clause down: { club, age, years }
            stats.renewal = saved.renewal && typeof saved.renewal === 'object' && saved.renewal.club
                ? { club: String(saved.renewal.club), age: Number(saved.renewal.age) || 0, years: Number(saved.renewal.years) || 0 } : null;
            // A new position taken from the manager's offer ({ step, to }), and how often the position came up this career
            stats.positionMove = saved.positionMove && typeof saved.positionMove === 'object' && typeof saved.positionMove.to === 'string'
                ? { step: Number(saved.positionMove.step) || 0, to: saved.positionMove.to } : null;
            stats.positionsAsked = clamp(Number(saved.positionsAsked) || 0, 0, 99);
            stats.positionsDrifted = clamp(Number(saved.positionsDrifted) || 0, 0, 99);
            // Your own position, and the last change of it ({ step, club, coach, why }) for moving back (older saves: none)
            stats.positionHome = typeof saved.positionHome === 'string' ? saved.positionHome : '';
            const changed = saved.positionChanged;
            stats.positionChanged = changed && typeof changed === 'object' && typeof changed.why === 'string'
                ? { step: Number(changed.step) || 0, club: String(changed.club || ''), coach: String(changed.coach || ''), why: changed.why } : null;
            // The clubs offered in each window ({ club: [steps] }), for fewer repeats and earned suitors
            stats.offered = {};
            if (saved.offered && typeof saved.offered === 'object') {
                for (const id of Object.keys(saved.offered)) {
                    if (Array.isArray(saved.offered[id])) stats.offered[id] = saved.offered[id].filter(Number.isFinite).slice(-4);
                }
            }
            // None saved (-1): trackCareer counts every season played so far as seen (the tests use this to start mid-career)
            stats.seasonsSeen = Number.isFinite(saved.seasonsSeen) ? Math.max(0, saved.seasonsSeen) : -1;
            // None saved: the boost on screen counts as rolled
            stats.rolled = 'rolled' in saved ? (typeof saved.rolled === 'string' ? saved.rolled : null) : boostSig();
        }
    }
    function saveStats() {
        storeSet('copero99_stats', stats);
    }
    function loadHistory() {
        const saved = storeGet('copero99_history');
        history = [];
        if (Array.isArray(saved)) {
            for (const item of saved) {
                if (!item || typeof item !== 'object') continue;
                const age = Number(item.age);
                if (!Number.isFinite(age)) continue;
                const gameOvr = Number(item.gameOvr);
                const ovr = Number(item.ovr);
                history.push({
                    age: age,
                    gameOvr: Number.isFinite(gameOvr) ? gameOvr : null,
                    ovr: Number.isFinite(ovr) ? ovr : null
                });
            }
            history = history.slice(-MAX_HISTORY);
        }
    }
    function saveHistory() {
        storeSet('copero99_history', history);
    }
    function loadHof() {
        const saved = storeGet('copero99_hof');
        hof = Array.isArray(saved) ? saved.filter(e => e && typeof e === 'object' && typeof e.seed === 'string').slice(-MAX_HOF) : [];
    }
    // Bumped whenever the Hall of Fame changes, so its list is only rebuilt then (renderHofList)
    let hofVersion = 0;
    function saveHof() {
        hofVersion++;
        storeSet('copero99_hof', hof);
    }
    function loadBoost() {
        const saved = storeGet('copero99_boost');
        boostMemo = saved && typeof saved.seed === 'string' && Number.isFinite(saved.ovr) ? saved : null;
    }
    function loadUi() {
        const saved = storeGet('copero99_ui');
        if (saved && typeof saved === 'object') {
            // Only the tab is remembered: after a reload the panel stays closed until you open it
            if (TABS.indexOf(saved.tab) >= 0) ui.tab = saved.tab;
            // "Your club" unless a theme was picked in Theme & font (older saves always named one, so they start on Your club)
            if (saved.themePicked && Object.prototype.hasOwnProperty.call(THEMES, saved.theme)) {
                ui.theme = saved.theme;
                ui.themePicked = true;
            }
            if (Object.prototype.hasOwnProperty.call(FONTS, saved.font)) ui.font = saved.font;
        }
    }
    function saveUi() {
        storeSet('copero99_ui', { tab: ui.tab, theme: ui.theme, themePicked: ui.themePicked, font: ui.font });
    }
    // A picked mode, and after the first season the boost, stay as they are, also through Load settings and Reset
    function keepLocked(next) {
        const keys = (stats.picked ? ['forceOVR99'] : [])
            .concat(careerStarted() ? ['boostTier', 'boostGrowth', 'boostCap', 'boostAbove', 'boostDecline', 'boostStart', 'boostStyle', 'boostPerks', 'boostSwing', 'boostPeak',
                'boostGoals', 'boostAssists', 'boostApps', 'boostRole', 'boostCharacter'] : []);
        const kept = {};
        for (const key of keys) kept[key] = config[key];
        return { ...next, ...kept };
    }

