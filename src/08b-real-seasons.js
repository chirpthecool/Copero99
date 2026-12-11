    // ========================================================================
    // Real seasons (Career and Sandbox): the role, games, goals, assists and a keeper's numbers from real data
    // (studies S3 and S4 on the Copero99 Studies page), with your OVR read on the EA FC scale
    // ========================================================================

    // Each club's real strength: the mean FC rating of its best eleven (EA's FIFA 23, or the newest FIFA that has the club)
    const CLUB_STRENGTH =
@include data/club-strength.json
    ;
    // The middle real strength of Copero's clubs at each world name (-1..5): clubs without a real one get it, and a club
    // whose world name changes in the Living world moves by the difference
    const LEVEL_STRENGTH = { [-1]: 66.8, 0: 67.9, 1: 70.6, 2: 72.6, 3: 75.5, 4: 79.2, 5: 85.1 };
    const baseStrength = (id) => {
        const team = gameData.teams[id];
        return CLUB_STRENGTH[id] !== undefined ? CLUB_STRENGTH[id] : LEVEL_STRENGTH[clamp(team ? team.rep[2] : 0, -1, 5)];
    };
    function realStrength(id) {
        const team = gameData.teams[id];
        if (!team) return LEVEL_STRENGTH[0];
        return baseStrength(id) + LEVEL_STRENGTH[clamp(repOf(id)[2], -1, 5)] - LEVEL_STRENGTH[clamp(team.rep[2], -1, 5)];
    }
    // A league's strength: the mean of its clubs' (La Liga's is 78.3)
    const leagueMemo = new Map();
    function leagueRealStrength(id) {
        const team = gameData.teams[id];
        if (!team) return LEAGUE_REF;
        const key = team.country + ':' + team.tier;
        if (!leagueMemo.has(key)) {
            const ids = Object.keys(gameData.teams).filter(other => gameData.teams[other].country === team.country && gameData.teams[other].tier === team.tier);
            leagueMemo.set(key, ids.reduce((sum, other) => sum + baseStrength(other), 0) / ids.length);
        }
        return leagueMemo.get(key);
    }
    // A straight line between points [[x, y], …], flat past the ends
    function curve(points, x) {
        if (x <= points[0][0]) return points[0][1];
        for (let i = 1; i < points.length; i++) {
            const [x1, y1] = points[i];
            if (x <= x1) {
                const [x0, y0] = points[i - 1];
                return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
            }
        }
        return points[points.length - 1][1];
    }

    // Roles by the share of league minutes (S4): none under 1%, barely 1-10%, fringe 10-35%, rotation 35-65%, starter 65%+
    const MINUTE_ROLES = [['none', 0, 0.01], ['barely', 0.01, 0.1], ['fringe', 0.1, 0.35], ['rotation', 0.35, 0.65], ['starter', 0.65, 0.95]];
    // The share of minutes behind a share of the club's games (a real regular plays 95% of the games for 100% of minutes;
    // fewer games mean more of them from the bench)
    const minutesShare = (games) => Math.min(0.97, Math.pow(Math.min(1, games / 0.95), 1 / 0.85));

    // Goals and assists per 90 minutes (S3): a striker rated 75-79 at a 74-77 club in La Liga, aged 24-26, times each factor
    const RATE90 = { goals: 0.33, assists: 0.12 };
    const POS_RATE = {
        goals: { ST: 1, LW: 0.633, RW: 0.606, CAM: 0.506, LM: 0.479, RM: 0.457, CM: 0.264, CDM: 0.158, CB: 0.121, LB: 0.109, RB: 0.104 },
        assists: { ST: 1, LW: 1.275, RW: 1.359, CAM: 1.231, LM: 1.224, RM: 1.239, CM: 0.766, CDM: 0.419, CB: 0.187, LB: 0.689, RB: 0.637 }
    };
    // By OVR (much steeper at the top: an 85+ scores ×1.7 what a 75-79 does), up to ×2.3 (a 92+: about Haaland's rate)
    const OVR_RATE = {
        goals: [[57, 0.558], [62, 0.624], [67, 0.725], [72, 0.843], [77, 1], [82, 1.197], [87, 1.7], [92, 2.3]],
        assists: [[57, 0.651], [62, 0.66], [67, 0.755], [72, 0.867], [77, 1], [82, 1.229], [87, 1.546], [92, 1.9]]
    };
    // By the club's strength
    const CLUB_RATE = {
        goals: [[64, 0.717], [67.5, 0.811], [71.5, 0.897], [75.5, 1], [79.5, 1.118], [84, 1.218]],
        assists: [[64, 0.67], [67.5, 0.756], [71.5, 0.868], [75.5, 1], [79.5, 1.126], [84, 1.32]]
    };
    // By age (rating held)
    const AGE_RATE = [[20, 1.05], [22, 1.03], [25, 1], [28, 0.97], [31, 0.93]];
    // Weaker leagues give more goals: ×1.07 for each point the league is weaker than La Liga (78.3), up to ×2
    const LEAGUE_REF = 78.3;
    const LEAGUE_RATE = { goals: 0.9325, assists: 0.9301 };
    // The best real seasons (99th percentile, goals and assists a game), with a little room
    const BEST_RATE = {
        goals: { ST: 0.88, LW: 0.82, RW: 0.76, CAM: 0.53, LM: 0.45, RM: 0.5, CM: 0.35, CDM: 0.26, CB: 0.2, LB: 0.21, RB: 0.21 },
        assists: { ST: 0.36, LW: 0.47, RW: 0.5, CAM: 0.52, LM: 0.44, RM: 0.41, CM: 0.37, CDM: 0.22, CB: 0.15, LB: 0.35, RB: 0.33 }
    };
    // Season luck: real regulars land between ×0.41 and ×1.81 of their expected rate four times in five (this spread,
    // plus the dice on each goal; a striker's 30-goal season stays rare: 28 in 24,733 real regular seasons)
    const SEASON_LUCK = 0.25;
    // Keepers: goals against a game by the club's strength (the keeper's own rating changes nearly nothing), and clean
    // sheets 0.62 − 0.25 × goals against
    const KEEPER_AGAINST = [[64, 1.53], [67.5, 1.49], [71.5, 1.4], [75.5, 1.35], [79.5, 1.23], [84, 0.97]];
    const CLEAN_SHEETS = [0.622, -0.254];

    // A whole number of events with this mean (Poisson), from a seeded generator
    function poisson(mean, rng) {
        if (!(mean > 0)) return 0;
        if (mean > 30) return Math.max(0, Math.round(mean + Math.sqrt(mean) * gauss(rng)));
        const limit = Math.exp(-mean);
        let k = 0;
        for (let p = rng(); p > limit; p *= rng()) k++;
        return k;
    }
    // A season's share of minutes from Copero's games (after the role trait), against its most for that club, and the
    // full games (90s) that makes
    function seasonShare(season) {
        const [domestic, continental] = repOf(season.teamId);
        const most = MAX_SEASON_APPS * gamesFactor(domestic, continental);
        const share = minutesShare(Number(season.stats.appearances) / most);
        return { role: MINUTE_ROLES.find(([, , hi]) => share < hi || hi === 0.95)[0], nineties: share * most };
    }
    // Expected goals or assists per 90 for the player at a club
    function rate90(kind, position, ovr, id, age) {
        const pos = POS_RATE[kind][position];
        if (pos === undefined) return 0;
        const league = clamp(Math.pow(LEAGUE_RATE[kind], leagueRealStrength(id) - LEAGUE_REF), 0.9, 2);
        return RATE90[kind] * pos * curve(OVR_RATE[kind], ovr) * curve(CLUB_RATE[kind], realStrength(id)) * curve(AGE_RATE, age) * league;
    }
    /**
     * The seasons not looked at yet, played the real way: Copero's games
     * stay (its role, the role trait; applyRealGames sets the real ones once
     * the Living world has played the season), and goals, assists, clean
     * sheets and goals against come from real rates over the minutes those
     * games mean, with a season's luck. Copero's own numbers stay on the
     * season for the rules that read them (c99Apps, c99Form).
     */
    function applyRealSeasons(state, mode) {
        if (gameData.status !== 'ready') return;
        const keeper = isKeeper(state);
        const position = state.player.position;
        if (!keeper && POS_RATE.goals[position] === undefined) return;
        for (let i = Math.max(0, stats.seasonsSeen); i < state.seasons.length; i++) {
            const season = state.seasons[i];
            const s = season && season.stats;
            if (!s || season.c99Role || season.suspended || !(Number(s.appearances) > 0) || !gameData.teams[season.teamId]) continue;
            const id = season.teamId;
            const ovr = mode === 'max' ? 99 : Number(season.overall) || 0;
            const age = Number(season.age) || 25;
            const { role, nineties } = seasonShare(season);
            const apps = Number(s.appearances);
            const rng = careerRng(state, 'real-season', i);
            const next = {};
            if (keeper) {
                const against = curve(KEEPER_AGAINST, realStrength(id)) * Math.exp(0.12 * gauss(rng));
                next.goalsConceded = poisson(against * apps, rng);
                const clean = clamp(CLEAN_SHEETS[0] + CLEAN_SHEETS[1] * against, 0.05, 0.7);
                next.cleanSheets = 0;
                for (let g = 0; g < apps; g++) if (rng() < clean) next.cleanSheets++;
                next.goals = 0;
                next.assists = 0;
            } else {
                const z = gauss(rng);
                const luck = { goals: Math.exp(SEASON_LUCK * z), assists: Math.exp(SEASON_LUCK * (0.6 * z + 0.8 * gauss(rng))) };
                for (const kind of ['goals', 'assists']) {
                    const mean = rate90(kind, position, ovr, id, age) * nineties * luck[kind];
                    next[kind] = Math.min(poisson(mean, rng), Math.round(apps * BEST_RATE[kind][position] * 1.1));
                }
            }
            for (const key of Object.keys(next)) {
                if (!Number.isFinite(s[key])) continue;
                if (state.totals && Number.isFinite(state.totals[key])) state.totals[key] += next[key] - s[key];
                s[key] = next[key];
            }
            season.c99Role = role;
            season.c99Real = true;
            changed = true;
        }
    }
