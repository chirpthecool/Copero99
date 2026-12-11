    // ========================================================================
    // Market value, the Transfermarkt way (study S2): every mode shows it, as Copero's own number only ever shows
    // ========================================================================

    // A 75-rated midfielder, aged 26, in La Liga, on a 3-year deal, who played 2,250+ minutes, in 2022 money
    const VALUE_BASE = 4554334;
    // By OVR, against a 75 (smoothed; Transfermarkt's 91s were Messi, Ronaldo, Mbappé and Lewandowski)
    const VALUE_OVR = [[50, 0.021], [55, 0.027], [60, 0.056], [65, 0.156], [70, 0.391], [75, 1], [80, 2.723], [85, 5.628], [88, 7.83], [90, 10.98], [91, 16.05], [94, 22]];
    const VALUE_AGE = { 17: 2.358, 18: 1.844, 19: 1.639, 20: 1.502, 21: 1.415, 22: 1.323, 23: 1.235, 24: 1.126, 25: 1.065, 26: 1, 27: 0.957, 28: 0.889, 29: 0.8,
        30: 0.683, 31: 0.541, 32: 0.419, 33: 0.32, 34: 0.246, 35: 0.182, 36: 0.155, 37: 0.124 };
    const VALUE_POS = { GK: 0.802, DEF: 0.968, MID: 1, FWD: 1.13 };
    const POS_GROUP = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF', ST: 'FWD', CF: 'FWD', LW: 'FWD', RW: 'FWD' };
    // Years left on the contract: 1, 2, 3, 4, 5+
    const VALUE_CONTRACT = [0.913, 0.913, 0.931, 1, 1.128, 1.228];
    // The league (against La Liga): pooled for Transfermarkt's 14 leagues, from players who moved for the rest
    const VALUE_LEAGUE = { ENG: [1.908, 1.094, 0.676], ITA: [1.419, 1.048], ESP: [1, 0.829], GER: [1.261, 0.865, 0.652], FRA: [1.319, 0.955], POR: [0.756],
        NED: [0.938], BEL: [1.155], TUR: [1.071], RUS: [1.323], SCO: [1.065], GRE: [1.023], UKR: [1.295], DEN: [1.161], AUT: [1.205], SUI: [1.093],
        MEX: [1.11], KOR: [1.019], KSA: [1.01], USA: [0.996], AUS: [0.976], JPN: [0.964], ARG: [0.907], CZE: [0.847], CHN: [0.846], ROU: [0.83],
        SWE: [0.749], POL: [0.741], NOR: [0.688], COL: [0.684], CHI: [0.584] };
    const OTHER_LEAGUE = 0.75;
    // Form: league minutes, goals and assists per 90 (forwards and midfielders), a league title, a continental cup played
    const VALUE_MINUTES = [[450, 0.673], [1350, 0.842], [2250, 0.919], [Infinity, 1]];
    const VALUE_SCORING = { FWD: [[0.15, 0.895], [0.3, 0.944], [0.5, 1.019], [0.75, 1.085], [Infinity, 1.176]],
        MID: [[0.15, 1.039], [0.3, 1.069], [0.5, 1.063], [0.75, 1.098], [Infinity, 1.206]] };
    const VALUE_CHAMPION = 1.155, VALUE_EUROPE = 1.236;
    // The club's name worldwide (international reputation 1-5)
    const VALUE_NAME = [1, 1, 1.05, 1.125, 1.131, 1.396];
    // Hype from the season's awards (not in the data: kept small)
    const VALUE_HYPE = { ballon_dor: 1.3, golden_boot: 1.1, golden_ball: 1.1, golden_glove: 1.05 };
    // Past €120M values grow more slowly (no player has been valued above €200M), never above €300M
    const VALUE_SOFT = 120e6, VALUE_MAX = 300e6;
    const bandOf = (bands, x) => bands.find(([upTo]) => x < upTo)[1];
    function valueOvr(ovr) {
        if (ovr < 50) return VALUE_OVR[0][1] * Math.pow(0.85, 50 - ovr);
        return Math.exp(curve(VALUE_OVR.map(([o, x]) => [o, Math.log(x)]), ovr));
    }
    /**
     * A player's value for an OVR and age at a club, after a
     * season `season` (its games, goals, trophies and awards; null: none yet).
     * `years` left on the contract (3 when unknown), `rng` the season's dice.
     */
    function marketValue(state, ovr, age, teamId, season, years, rng) {
        const team = gameData.teams[teamId];
        const group = POS_GROUP[state.player.position] || 'MID';
        const tier = Number(season && season.competitionTier) || (team ? team.tier : 1);
        const league = team ? (VALUE_LEAGUE[team.country] || [])[tier - 1] || OTHER_LEAGUE * (tier > 1 ? 0.85 : 1) : OTHER_LEAGUE;
        let value = VALUE_BASE * valueOvr(ovr) * (VALUE_AGE[clamp(age, 17, 37)] * (age > 37 ? Math.pow(0.8, age - 37) : 1)) * VALUE_POS[group] * league *
            VALUE_CONTRACT[clamp(years === undefined ? 3 : years, 1, 5)] * VALUE_NAME[clamp(team ? repOf(teamId)[2] : 0, 0, 5)];
        if (season && season.stats) {
            const s = season.stats;
            const minutes = season.suspended ? 0 : (Number(s.appearances) || 0) * (group === 'GK' ? 90 : 72);
            value *= bandOf(VALUE_MINUTES, minutes);
            if (VALUE_SCORING[group] && minutes >= 450) value *= bandOf(VALUE_SCORING[group], ((Number(s.goals) || 0) + (Number(s.assists) || 0)) / minutes * 90);
            const won = (Array.isArray(season.trophies) ? season.trophies : []).concat(ownTrophies(season));
            if (won.indexOf('league') >= 0 && tier === 1) value *= VALUE_CHAMPION;
            if (playedContinental(state, season)) value *= VALUE_EUROPE;
            for (const key of (Array.isArray(season.awards) ? season.awards : []).concat(ownTrophies(season))) value *= VALUE_HYPE[key] || 1;
            if (season.suspended && currentMode()) value *= banFallout(state, banStart(state.seasons, state.seasons.indexOf(season))).value;
        }
        value *= Math.exp(0.1 * gauss(rng));
        if (perkOn('marketable')) value *= 1.5;
        value *= 1 + character('profile') / 100;
        if (value > VALUE_SOFT) value = VALUE_SOFT * Math.sqrt(value / VALUE_SOFT);
        return roundValue(Math.min(VALUE_MAX, value));
    }
    // The season's club played a continental cup (the Living world's, or a continental trophy)
    function playedContinental(state, season) {
        const result = worldOf(state) && world.results[state.seasons.indexOf(season)];
        if (result && Array.isArray(result.comps)) return result.comps.some(comp => CONTINENTAL_CUPS.indexOf(comp.key) >= 0 && comp.lv !== -1);
        return (Array.isArray(season.trophies) ? season.trophies : []).some(key => key.indexOf('continental') === 0);
    }
    // A season's value (each at its OVR and age, after its own form), once, when the season is first seen (processSeasons)
    function seasonValue(state, index) {
        const season = state.seasons[index];
        if (!season || !Number.isFinite(season.marketValue) || gameData.status !== 'ready') return;
        const value = marketValue(state, Number(season.overall) || 0, Number(season.age) || 25, season.teamId, season, 3, careerRng(state, 'value', index));
        if (season.marketValue !== value) {
            season.marketValue = value;
            changed = true;
        }
    }
    // The player's value now: the new OVR and age, after the last season played, on the contract left (every pass)
    function playerValue(state) {
        const seasons = state.seasons;
        const last = seasons[seasons.length - 1];
        if (!last || !Number.isFinite(state.player.marketValue) || gameData.status !== 'ready') return;
        const now = marketValue(state, Number(state.player.overall) || 0, Number(state.player.age) || 25, state.currentTeamId || last.teamId, last,
            Math.max(1, contractLeft(state)), careerRng(state, 'value', seasons.length));
        if (state.player.marketValue !== now) {
            state.player.marketValue = now;
            changed = true;
        }
    }
    // ========================================================================
    // Fees and budgets (study S2): a club only comes in for you when it can pay what your club asks
    // ========================================================================

    // The fee against your value: by age (clubs pay more for youth), years left on your deal (1, 2, 3, 4, 5+) and the buyer's
    // league (English clubs pay most)
    const FEE_AGE = [[20, 1.68], [23, 1.13], [27, 0.91], [30, 0.7], [Infinity, 0.62]];
    const FEE_CONTRACT = [0, 0.83, 1, 1.21, 1.36, 1.36];
    const FEE_BUYER = { ENG: 1.41, FRA: 1.14, ITA: 1.14, GER: 0.95, ESP: 1, POR: 1, NED: 0.88, BEL: 1, DEN: 0.94, SCO: 0.98, TUR: 0.67, RUS: 0.75, GRE: 0.62, UKR: 0.9 };
    const FEE_OTHER = 0.83;
    // A club's squad value by its real strength; the biggest fee it pays is about `share` of it, more in rich leagues
    const SQUAD_VALUE = [[64, 13.6e6], [67.5, 22e6], [71.5, 39.9e6], [75.5, 99e6], [79.5, 231.8e6], [84, 635.5e6], [88, 1.2e9]];
    const BUDGET_SHARE = 0.15;
    // No fee above the world record (about €222M, Neymar), and clubs break their record for a world-class player (85+)
    const FEE_MAX = 250e6, STAR_STRETCH = { from: 85, times: 2 };
    // What a club pays your club for you now (0 once your contract has run out: you leave on a free)
    function transferFee(state, buyer, years = contractLeft(state)) {
        const team = gameData.teams[buyer];
        if (years <= 0 || !team) return 0;
        const age = Number(state.player.age) || 25;
        return roundValue(Math.min(FEE_MAX, (Number(state.player.marketValue) || 0) * bandOf(FEE_AGE, age) * FEE_CONTRACT[Math.min(years, 5)] * (FEE_BUYER[team.country] || FEE_OTHER)));
    }
    // A club can sign you: it can pay the fee
    // (`years`: the contract left, when the caller already knows it: the market asks for every club)
    const canAfford = (state, id, years) => transferFee(state, id, years) <= transferBudget(id) * ((Number(state.player.overall) || 0) >= STAR_STRETCH.from ? STAR_STRETCH.times : 1);
    // The biggest fee a club can pay this season (its strength moves with the Living world)
    function transferBudget(id) {
        const team = gameData.teams[id];
        if (!team) return 0;
        const squad = Math.exp(curve(SQUAD_VALUE.map(([s, v]) => [s, Math.log(v)]), realStrength(id)));
        return squad * BUDGET_SHARE * ((VALUE_LEAGUE[team.country] || [])[team.tier - 1] || OTHER_LEAGUE);
    }
    // A club card's deal in words: the fee and the contract's length (Career and Sandbox)
    function dealText(state, id, age) {
        const fee = transferFee(state, id);
        const years = weightedPick(CONTRACT_YEARS.find(([from]) => age >= from)[1], ([, weight]) => weight, careerRng(state, 'contract', id, age))[0];
        return (fee ? 'Fee about ' + money(fee) : 'A free transfer') + ', a ' + years + '-year contract';
    }
