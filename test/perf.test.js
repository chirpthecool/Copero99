// 1.2.1's speed-ups must give the same results as before: the cached club lists, the per-seed era/form caches,
// the offers kept between passes, and weightedPick working each weight out once
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const h = boot({ state: career({ seed: 'perf-1', club: 'real-madrid', age: 22, ovr: 75, seasons: 1 }) });
    await h.wait(800);
    const T = h.T;

    // weightedPick: the same pick as the old walk that asked for each weight twice
    const oldPick = (keys, weightOf, roll) => {
        let pick = roll * keys.reduce((sum, key) => sum + weightOf(key), 0);
        return keys.find(key => (pick -= weightOf(key)) < 0) || keys[0];
    };
    let same = 0;
    for (let n = 0; n < 3000; n++) {
        const keys = Array.from({ length: 1 + (n % 9) }, (_, k) => 'k' + k);
        const weights = keys.map((_, k) => ((n * 7 + k * 13) % 5 === 0 ? 0 : ((n * 31 + k * 17) % 97) / 10));
        const weightOf = key => weights[keys.indexOf(key)];
        const roll = ((n * 2654435761) % 1000) / 1000;
        if (T.weightedPick(keys, weightOf, () => roll) === oldPick(keys, weightOf, roll)) same++;
    }
    ok(same === 3000, 'weightedPick picks as before', same);
    ok(T.weightedPick(['a', 'b'], () => 0, () => 0.5) === 'a', 'all-zero weights fall back to the first key');

    // The cached top-flight lists match a fresh filter, and are the same object each time
    const fresh = Object.keys(T.gameData.teams).filter(id => T.gameData.teams[id].tier === 1 && T.gameData.teams[id].confed === 'UEFA');
    ok(JSON.stringify(T.topFlight('confed', 'UEFA')) === JSON.stringify(fresh), 'topFlight matches a fresh filter');
    ok(T.topFlight('confed', 'UEFA') === T.topFlight('confed', 'UEFA'), 'topFlight is cached');

    // Era and form caches belong to one world seed: switching seeds and back gives the first answers again
    const w = T.world();
    const seed = w.seed;
    const ids = ['real-madrid', 'manchester-city', 'boca-juniors', 'aragua-fc'];
    const read = () => ids.map(id => [0, 3, 7, 12].map(i => T.clubEra(id, i) + '/' + T.clubForm(id, i)).join()).join('|');
    const first = read();
    ok(read() === first, 'era and form are stable within a seed');
    w.seed = seed + ':other';
    const other = read();
    w.seed = seed;
    ok(read() === first, 'era and form return after switching seeds', [first, other]);
    ok(other !== first, 'another seed gives another world');

    // Offers: asking twice in a row gives the same cards (the second from the cache)
    const st = career({ seed: 'perf-offers', club: 'boca-juniors', age: 23, ovr: 82, seasons: 2 });
    const card = () => ({ id: 'transfer-1', type: 'transfer', options: ['river-plate', 'racing-club', 'independiente'].map((teamId, k) => ({ id: 'o' + k, type: 'join_club', teamId })) });
    const one = card(), again = card();
    T.applyOffers(st, one, 'boost');
    T.applyOffers(st, again, 'boost');
    const a = JSON.stringify(one.options), b = JSON.stringify(again.options);
    ok(a !== JSON.stringify(card().options) && a === b, 'offers are the same when asked again', [a, b]);

    done();
})();
