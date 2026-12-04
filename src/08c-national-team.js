    // ========================================================================
    // National team call-ups (study S5, Career and Sandbox): a chance from how far above or below your nation's bar
    // you are, not Copero's sure call-up at a fixed OVR
    // ========================================================================

    // Each nation's bar: its 20th-best outfield player in FIFA 23; other nations use Copero's own bar for their world name
    const NATION_BAR = { ESP: 83, FRA: 82, ENG: 82, GER: 82, BRA: 82, ITA: 81, POR: 81, ARG: 80, NED: 79, BEL: 77, DEN: 76, CRO: 76, AUT: 75,
        MEX: 75, CZE: 74, MAR: 74, USA: 74, POL: 73, SCO: 73, SWE: 73, NOR: 73, UKR: 73, GHA: 72, ROU: 71, IRL: 70, WAL: 70, AUS: 70, HUN: 68,
        CAN: 67, CHN: 67, ISL: 67, NIR: 66, FIN: 66, NZL: 63, QAT: 61 };
    const COPERO_BAR = [60, 70, 74, 78, 80, 83];
    // Called up (%) by OVR minus the bar (the real curve to +8, then on towards the sure thing: stars still miss the odd camp)
    const CALL_UP = [[-10, 0], [-8, 0.5], [-6, 2.2], [-5, 4], [-4, 7], [-3, 12.4], [-2, 19.4], [-1, 29.5], [0, 42.5], [1, 53.8], [2, 63.3], [3, 69.8],
        [4, 74.4], [5, 77.8], [6, 81.2], [8, 85], [12, 92], [20, 97]];
    // Near the bar (within `near`), managers pick youth over experience: the chance × by age
    const CALL_UP_AGE = { near: 4, ages: [[21, 1.15], [24, 1.12], [30, 1], [33, 0.84], [Infinity, 0.64]] };
    // A player in the squad tends to stay in it: `keep` of the chance he'd miss is taken away; one left out comes back less
    const CALL_UP_KEEP = { keep: 0.5, out: 0.75 };
    // A season's national games (Copero's own: 10), fewer near the bar (a squad player)
    const NATION_GAMES = 10;
    const nationBar = (nationality) => NATION_BAR[String(nationality.fifa_code || '').trim().toUpperCase()] ??
        COPERO_BAR[clamp(Number(nationality.international_reputation) || 0, 0, COPERO_BAR.length - 1)];
    // The chance a player of this OVR and age is called up this time
    function callUpOdds(nationality, ovr, age, before) {
        const gap = ovr - nationBar(nationality);
        let p = curve(CALL_UP, gap) / 100;
        if (Math.abs(gap) <= CALL_UP_AGE.near) p *= bandOf(CALL_UP_AGE.ages, age);
        if (before === true) p += (1 - p) * CALL_UP_KEEP.keep;
        else if (before === false) p *= CALL_UP_KEEP.out;
        return clamp(p, 0, 0.98);
    }
    /**
     * The decisions not looked at yet (each decision is one of Copero's
     * national-team periods): called up or not by the real odds, once, kept on
     * its first season (c99Called). A call-up Copero didn't make gets national
     * games and goals at real rates; one it made that the odds turn down is
     * taken away, with its games and any tournament won in it.
     */
    function applyNationalTeam(state, mode) {
        if (!mode || gameData.status !== 'ready' || !Array.isArray(state.seasons)) return;
        const nationality = state.player.nationality || {};
        if (!nationality.fifa_code) return;
        if (!Array.isArray(state.nationalTeamPeriods)) state.nationalTeamPeriods = [];
        const periods = state.nationalTeamPeriods;
        const groups = new Map();
        for (const season of state.seasons) {
            if (!season || !Number.isFinite(season.periodIndex)) continue;
            if (!groups.has(season.periodIndex)) groups.set(season.periodIndex, []);
            groups.get(season.periodIndex).push(season);
        }
        let before = null;
        for (const [index, seasons] of groups) {
            const first = seasons[0];
            const copero = periods.find(period => period && period.periodIndex === index);
            if (first.c99Called === undefined) {
                const played = seasons.filter(season => !season.suspended);
                const odds = played.length ? played.reduce((sum, season) => sum + callUpOdds(nationality, Number(season.overall) || 0, Number(season.age) || 25, before), 0) / played.length : 0;
                first.c99Called = careerRng(state, 'national', index)() < odds;
                if (first.c99Called && !copero) addPeriod(state, index, played);
                else if (!first.c99Called && copero) dropPeriod(state, copero, seasons);
                changed = true;
            }
            before = first.c99Called;
        }
    }
    function addPeriod(state, index, seasons) {
        const player = state.player;
        const keeper = player.position === 'GK';
        const stats = { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, goalsConceded: 0 };
        const rng = careerRng(state, 'national-stats', index);
        for (const season of seasons) {
            const ovr = Number(season.overall) || 0, age = Number(season.age) || 25;
            const share = clamp(0.4 + 0.08 * (ovr - nationBar(player.nationality || {})), 0.3, 1);
            const games = Math.round(NATION_GAMES * share * (0.8 + 0.4 * rng()));
            stats.appearances += games;
            if (keeper) {
                stats.goalsConceded += poisson(games * 1.1, rng);
                stats.cleanSheets += Math.round(games * 0.35);
            } else {
                stats.goals += poisson(rate90('goals', player.position, ovr, season.teamId, age) * games * 0.75, rng);
                stats.assists += poisson(rate90('assists', player.position, ovr, season.teamId, age) * games * 0.75, rng);
            }
        }
        const last = seasons[seasons.length - 1];
        const period = { id: state.seed + '-national-team-period-' + index, periodIndex: index, ageStart: seasons[0].age, ageEnd: last.age,
            nationalityFifaCode: (player.nationality || {}).fifa_code, overall: last.overall, stats: stats, c99Added: true };
        const at = state.nationalTeamPeriods.findIndex(p => p && p.periodIndex > index);
        state.nationalTeamPeriods.splice(at < 0 ? state.nationalTeamPeriods.length : at, 0, period);
        addTotals(state, stats, 1);
    }
    function dropPeriod(state, period, seasons) {
        state.nationalTeamPeriods.splice(state.nationalTeamPeriods.indexOf(period), 1);
        addTotals(state, period.stats || {}, -1);
        // Its tournaments were won without you: off the season, the totals and the celebration Copero is about to show
        for (const season of seasons) {
            for (const key of ['world_cup', 'national_continental']) {
                while (Array.isArray(season.trophies) && season.trophies.indexOf(key) >= 0) takeTrophy(state, season, key);
            }
        }
    }
    function addTotals(state, add, sign) {
        if (!state.totals) return;
        for (const key of ['appearances', 'goals', 'assists', 'cleanSheets', 'goalsConceded']) {
            state.totals[key] = Math.max(0, (Number(state.totals[key]) || 0) + sign * (Number(add[key]) || 0));
        }
    }
