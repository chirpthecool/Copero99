// Runs every test/*.test.js on the built script, one after another (node test/run.js [name filter])
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
execFileSync(process.execPath, [path.join(root, 'build.js')], { stdio: 'inherit' });

(async () => {
    // Download Copero's file once, before the suites. Copero's site turns GitHub's servers away, so there only the
    // build (with its checks) is tested
    try {
        await require('./game').gameFile();
    } catch (e) {
        if (!process.env.GITHUB_ACTIONS) throw e;
        console.log('::notice::Copero\'s site can\'t be reached from GitHub (' + e.message + '): only the build was checked.');
        process.exit(0);
    }
    const filter = process.argv[2] || '';
    const suites = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && f.includes(filter)).sort();
    let failed = 0;
    for (const suite of suites) {
        const started = Date.now();
        const run = spawnSync(process.execPath, [path.join(__dirname, suite)], { encoding: 'utf8', timeout: 10 * 60 * 1000 });
        const out = (run.stdout || '') + (run.stderr || '');
        const summary = (out.match(/\d+ passed, \d+ failed/g) || []).pop() || 'no result';
        const bad = run.status !== 0;
        if (bad) failed++;
        console.log((bad ? 'FAIL ' : 'ok   ') + suite.padEnd(36) + summary + '  (' + ((Date.now() - started) / 1000).toFixed(1) + ' s)');
        if (bad) console.log(out.split('\n').filter(line => /FAIL|Error|at /.test(line)).slice(0, 30).join('\n'));
    }
    console.log(failed ? failed + ' suite(s) failed' : 'All ' + suites.length + ' suites passed');
    process.exit(failed ? 1 : 0);
})();
