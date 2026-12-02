// Achievements stay off the Copero account in Boost and Sandbox careers, and count in Vanilla ones
const { ready, boot, career } = require('./boot');

function treble(seed) {
    const st = career({ age: 25, ovr: 85, seed, club: 'real-madrid', seasons: 4 });
    st.seasons[2].trophies = ['league']; // champions qualify for the Champions League (it's taken back otherwise)
    st.seasons[3].trophies = ['league', 'cup', 'continental_primary'];
    return st;
}

async function run(picked, seed, outbox) {
    const store = { copero99_stats: JSON.stringify({ seed, picked, seasonsSeen: -1 }) };
    const h = boot({ state: null, store });
    h.T.CONTINENTAL_KEEP.fill(1); // Copero's Champions League always stays, whatever the seed
    const sent = [];
    // Copero's sync function (its code builds `detectedAt` with toISOString) and its outbox copy, after the career hook
    const sync = function (codes) { const at = new Date().toISOString(); codes.forEach(code => sent.push({ code, detectedAt: at })); };
    const pending = new Map();
    const syncHook = { memoizedState: [sync, []], queue: null, next: null };
    const refHook = { memoizedState: { current: pending }, queue: null, next: null };
    syncHook.next = refHook;
    const el = h.win.document.querySelector('[data-career-phase]');
    el.__reactFiber$test.memoizedState.next = syncHook;
    if (outbox) h.win.localStorage.setItem('copero:career-achievement-outbox:v2:acc', JSON.stringify(outbox));
    await h.wait(2500);
    h.page.state = treble(seed);
    await h.wait(1500);
    syncHook.memoizedState[0](new Set(['the_treble']));
    return { h, sent, pending, syncHook };
}

(async () => {
    await ready();
    let ok = 0, bad = 0;
    const check = (c, m) => { c ? ok++ : (bad++, console.log('FAIL', m)); };

    for (const picked of ['boost', 'sandbox']) {
        const { h, sent, syncHook } = await run(picked, 'a-' + picked);
        check(syncHook.memoizedState[0].c99Guard === true, picked + ': Copero\'s sync swapped');
        check(sent.length === 0, picked + ': nothing synced: ' + JSON.stringify(sent));
        const list = h.win.document.documentElement.getAttribute('data-c99-blocked-ach') || '';
        check(list.split(' ').includes('the_treble'), picked + ': the treble listed for the fetch filter: ' + list);
        check(JSON.parse(h.store.copero99_ach_blocked).includes('the_treble'), picked + ': blocked list saved');
    }

    // Vanilla: synced as Copero does, and a code blocked before is allowed again
    {
        const store0 = { copero99_ach_blocked: JSON.stringify(['the_treble']) };
        const h = boot({ state: null, store: Object.assign(store0, { copero99_stats: JSON.stringify({ seed: 'v1', picked: 'vanilla', seasonsSeen: -1 }) }) });
        const sent = [];
        const sync = function (codes) { const at = new Date().toISOString(); codes.forEach(code => sent.push({ code, detectedAt: at })); };
        const syncHook = { memoizedState: [sync, []], queue: null, next: null };
        h.win.document.querySelector('[data-career-phase]').__reactFiber$test.memoizedState.next = syncHook;
        await h.wait(2500);
        h.page.state = treble('v1');
        await h.wait(1500);
        syncHook.memoizedState[0](new Set(['the_treble']));
        check(sent.length === 1, 'vanilla: synced');
        check(!JSON.parse(h.store.copero99_ach_blocked).includes('the_treble'), 'vanilla: the treble allowed again');
        check((h.win.document.documentElement.getAttribute('data-c99-blocked-ach') || '') === '', 'vanilla: nothing for the filter');
    }

    // An outbox entry from before is kept; a blocked one is cleaned out of the outbox and the page's copy
    {
        const { h } = await run('boost', 'o1', [{ code: 'the_treble', detectedAt: '2026-01-01T00:00:00.000Z' }]);
        const list = h.win.document.documentElement.getAttribute('data-c99-blocked-ach') || '';
        check(!list.includes('the_treble'), 'a code already waiting is not blocked');
        check(JSON.parse(h.win.localStorage.getItem('copero:career-achievement-outbox:v2:acc')).length === 1, 'and stays in the outbox');
    }
    {
        const r = await run('boost', 'o2');
        r.h.win.localStorage.setItem('copero:career-achievement-outbox:v2:acc', JSON.stringify([{ code: 'the_treble', detectedAt: 'x' }, { code: 'goat', detectedAt: 'y' }]));
        r.pending.set('the_treble', { code: 'the_treble', detectedAt: 'x' });
        r.pending.set('goat', { code: 'goat', detectedAt: 'y' });
        await r.h.wait(1200);
        const box = JSON.parse(r.h.win.localStorage.getItem('copero:career-achievement-outbox:v2:acc'));
        check(box.length === 1 && box[0].code === 'goat', 'outbox cleaned: ' + JSON.stringify(box));
        check(!r.pending.has('the_treble') && r.pending.has('goat'), 'page copy cleaned');

        // The page's fetch filter, run in a stand-in window
        const T = r.h.T;
        const calls = [];
        const fake = { fetch: (url, init) => { calls.push(init && init.body); return Promise.resolve('sent'); } };
        const doc = { documentElement: { getAttribute: () => 'the_treble' } };
        const run2 = new Function('window', 'document', 'Response', 'batch', '(' + T.pageAchievementFilter.toString() + ')(batch);');
        class FakeResponse { constructor(body, o) { this.body = body; this.status = o.status; } }
        run2(fake, doc, FakeResponse, '/career-simulator/achievements/batch');
        const url = '/v2/minigames/career-simulator/achievements/batch';
        const a = await fake.fetch(url, { method: 'POST', body: JSON.stringify({ achievements: [{ code: 'the_treble' }, { code: 'goat' }] }) });
        check(a === 'sent' && JSON.parse(calls[0]).achievements.map(x => x.code).join() === 'goat', 'filter drops the treble, sends goat');
        const b = await fake.fetch(url, { method: 'POST', body: JSON.stringify({ achievements: [{ code: 'the_treble' }] }) });
        check(b instanceof FakeResponse && b.status === 200 && calls.length === 1, 'nothing left: answered without sending');
        await fake.fetch('/v1/other', { method: 'POST', body: '{"achievements":[{"code":"the_treble"}]}' });
        check(calls.length === 2 && calls[1].includes('the_treble'), 'other requests untouched');
    }
    console.log(ok + ' passed, ' + bad + ' failed');
    process.exit(bad ? 1 : 0);
})();
