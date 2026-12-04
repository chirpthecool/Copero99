// Copero's game file (its career simulator code and club data). It isn't part of this repo: it's downloaded from
// copero.com.ar once and kept in test/.cache/. Set COPERO_GAME to use a copy you already have.
const fs = require('fs');
const path = require('path');

const CACHE = path.join(__dirname, '.cache', 'career.js');
const SITE = 'https://copero.com.ar';

async function download() {
    const get = async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
        return res.text();
    };
    const page = await get(SITE + '/juegos/simulador-carrera');
    const index = (page.match(/\/assets\/index-[\w-]+\.js/) || [])[0];
    if (!index) throw new Error('Copero\'s page names no index-*.js');
    const name = ((await get(SITE + index)).match(/CareerSimulatorPage-[\w-]+\.js/) || [])[0];
    if (!name) throw new Error('Copero\'s index file names no CareerSimulatorPage-*.js');
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, await get(SITE + '/assets/' + name));
    console.log('Downloaded Copero\'s ' + name);
}

// The game file's text (downloads it the first time)
async function gameFile() {
    if (process.env.COPERO_GAME) return fs.readFileSync(process.env.COPERO_GAME, 'utf8');
    if (!fs.existsSync(CACHE)) await download();
    return fs.readFileSync(CACHE, 'utf8');
}

module.exports = { gameFile, download, CACHE };
if (require.main === module) download().catch(e => { console.error(e.message); process.exit(1); });
