// The worst case for layout checks on phones: a career stretched to the oldest age the script plays (45), every
// season at one of the clubs with the longest names in Copero's list, a full trophy haul each season, the most
// games, goals and assists, a long surname and a big market value. Only fields Copero's career state really has.
// lateCareer(state, { total }) -> a new state built on a real one (the one given is left alone). `total` sets every
// career total to one big number, to check the header with more digits than any real career reaches.
// Self-contained (no outside names), so the live phone check can send it to the page with toString().
function lateCareer(base, options) {
    const opts = options || {};
    const clubs = ['ldu-portoviejo', 'gimnasia-chivilcoy', 'circulo-deportivo-otamendi', 'leones-negros', 'defensores-de-belgrano-villa-ramallo', 'atletico-independiente-siguatepeque'];
    const perPeriod = { long: 1, normal: 2, express: 3 }[base.mode] || 2;
    const state = JSON.parse(JSON.stringify(base));
    const played = state.seasons;
    const template = played[played.length - 1] || {
        id: 's0', age: 16, overall: 50, teamId: clubs[0], periodIndex: 1, suspended: false,
        stats: { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, goalsConceded: 0 }, trophies: [], awards: [], marketValue: 0
    };
    const keeper = /^(GK|POR)$/i.test(String(state.player.position || ''));
    const firstAge = played.length ? Number(played[played.length - 1].age) + 1 : 16;
    let period = played.length ? Number(template.periodIndex) || 1 : 1;
    let inPeriod = played.length ? played.filter(s => Number(s.periodIndex) === period).length : 0;
    for (let age = firstAge; age <= 44; age++) {
        if (inPeriod === perPeriod) { period++; inPeriod = 0; }
        inPeriod++;
        played.push(Object.assign({}, template, {
            id: 'late-' + age, age, overall: 99, teamId: clubs[age % clubs.length], periodIndex: period, suspended: false,
            stats: keeper ? { appearances: 70, goals: 0, assists: 0, cleanSheets: 40, goalsConceded: 99 } : { appearances: 70, goals: 99, assists: 99, cleanSheets: 0, goalsConceded: 0 },
            trophies: ['league', 'cup', 'continental_primary', 'club_world_cup'], awards: keeper ? ['golden_glove'] : ['ballon_dor', 'golden_boot'], marketValue: 250e6
        }));
    }
    const sum = key => played.reduce((total, s) => total + (Number(s.stats && s.stats[key]) || 0), 0);
    const big = opts.total;
    state.totals = Object.assign({}, state.totals, {
        appearances: big || sum('appearances'), goals: big || sum('goals'), assists: big || sum('assists'),
        cleanSheets: big || sum('cleanSheets'), goalsConceded: big || sum('goalsConceded'),
        trophies: big || played.reduce((n, s) => n + s.trophies.length, 0), awards: big || played.reduce((n, s) => n + (s.awards || []).length, 0)
    });
    Object.assign(state.player, { age: 45, overall: 99, marketValue: 250e6, lastName: 'Wolfeschlegelsteinhausenbergerdorff' });
    state.currentTeamId = played[played.length - 1].teamId;
    if ('contractTeam' in state) state.contractTeam = state.currentTeamId;
    state.step = (Number(state.step) || 0) + 1;
    return state;
}

module.exports = { lateCareer };
