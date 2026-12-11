// The Wikipedia theme's article, part 2: the linking pass (first mentions, overlaps, special characters, shared names),
// links that open pages (red links, back, tabs), the seeded early life, the prose with full and sparse careers, the
// "View in Hall of Fame" button and the browser's own tooltips inside the article
const { ready, boot, career, checks } = require('./boot');

(async () => {
    await ready();
    const { ok, done } = checks();
    const store = { copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true, theme: 'wikipedia' }) };
    const h = boot({ state: career({ seed: 'links-1', club: 'arsenal', age: 24, ovr: 75, seasons: 6 }), store });
    await h.wait(1500);
    const T = h.T;
    const doc = h.win.document;
    for (let i = 0; i < 40 && T.gameData.status !== 'ready'; i++) await h.wait(100);
    ok(T.gameData.status === 'ready', 'game data loaded');
    const teams = T.gameData.teams;
    const name = (id) => teams[id].name;

    // ---- The linking pass ----
    const reg = T.wikiRegistry();
    reg.add('nation:Brazil', 'Brazil national football team', ['Brazil national team']);
    reg.add('country:BRA', 'Brazil', ['Brazil']);
    reg.add('award:Ballon', "Ballon d'Or", ["Ballon d'Or"]);
    reg.add('comp:Copa', 'Copa Libertadores', ['Copa Libertadores']);
    reg.add('comp:Odd', '1. FC (U-19) [B]', ['1. FC (U-19) [B]']);
    reg.add('comp:first', 'Primera División', ['Primera División']);
    reg.add('comp:second', 'Primera División', ['Primera División']);
    const seen = new Set();
    const linked = (runs) => T.wikiLinkRuns(runs, reg, seen);
    const keys = (runs) => runs.filter(r => r && r.to).map(r => r.to);
    let out = linked(["He won the Ballon d'Or and then the Ballon d'Or again."]);
    ok(JSON.stringify(keys(out)) === '["award:Ballon"]' && out.map(r => (typeof r === 'string' ? r : r.a)).join('') === "He won the Ballon d'Or and then the Ballon d'Or again.",
        'the first mention is linked, a repeat is plain text, the words are unchanged', out);
    out = linked(['The Ballon d’Or (curly) was already linked.']);
    ok(keys(out).length === 0, 'a curly apostrophe is the same name, and a repeat');
    out = linked(['He made his debut for the Brazil national team, then left Brazil.']);
    ok(JSON.stringify(keys(out)) === '["nation:Brazil","country:BRA"]' && out[1].a === 'Brazil national team' && out[3].a === 'Brazil', 'the longer name wins where names overlap', out);
    out = T.wikiLinkRuns(['Brazilian fans in Brazil'], reg, new Set());
    ok(JSON.stringify(keys(out)) === '["country:BRA"]' && out[0] === 'Brazilian fans in ', 'part of a longer word is never a match', out);
    out = T.wikiLinkRuns(['Won the 1. FC (U-19) [B] title'], reg, new Set());
    ok(JSON.stringify(keys(out)) === '["comp:Odd"]', 'names with regex characters match as plain text', out);
    out = T.wikiLinkRuns(['Primera División', { a: 'Primera División', to: 'comp:second' }], reg, new Set());
    ok(JSON.stringify(keys(out)) === '["comp:first","comp:second"]', 'a shared name goes to the entity added first; an explicit link keeps its own', out);
    out = T.wikiLinkRuns([{ a: 'Somewhere' }, { a: 'Somewhere' }, { b: 'Brazil' }, { ref: 'x' }], reg, new Set());
    ok(out[0].to === 'missing:Somewhere' && out[1] === 'Somewhere' && out[2].b === 'Brazil' && out[3].ref === 'x', 'an unknown name is a red link once; bold and citations are left alone', out);
    ok(JSON.stringify(T.wikiLinkRuns([], reg, new Set())) === '[]' && JSON.stringify(T.wikiLinkRuns(['x'], T.wikiRegistry(), new Set())) === '["x"]', 'nothing to link: unchanged');

    // ---- A decorated career and its article ----
    const lg = (id) => T.gameData.leagues[teams[id].country + ':1'];
    const cont = (id) => (T.gameData.continental[teams[id].confed] || {}).continental_primary;
    const names = { league: lg, continental_primary: cont, world_cup: () => 'FIFA World Cup' };
    const entryOf = (o) => {
        const seasonList = o.plan.map(([id, x], i) => {
            x = x || {};
            const tr = x.t || [], aw = x.a || [];
            return Object.assign({ age: (o.age0 || 17) + i, teamId: id, tier: 1, up: false, club: name(id), ovr: 70 + i, apps: x.apps === undefined ? 30 + i : x.apps,
                goals: x.goals === undefined ? 8 + i : x.goals, assists: 4, trophies: tr, awards: aw,
                won: tr.map(k => names[k](id)).concat(aw.map(k => ({ ballon_dor: "Ballon d'Or", golden_boot: 'Golden Boot' })[k])) }, x.extra || {});
        });
        const national = o.national || [];
        return { seed: o.seed, name: o.name || 'Ferreira', country: o.country === undefined ? 'Brazil' : o.country, code: o.code === undefined ? 'BRA' : o.code, confed: 'CONMEBOL',
            position: o.position || 'ST', number: 9, retiredAt: (o.age0 || 17) + o.plan.length, peak: 90, apps: 0, goals: 0, assists: 0, trophyCount: 0, awardCount: 0,
            trophies: {}, awards: {}, stints: [], seasonList: seasonList, ntApps: national.reduce((s, p) => s + p.apps, 0), ntGoals: national.reduce((s, p) => s + p.goals, 0),
            national: national, ended: 'voluntary', year0: 2026, kind: 'copero', boost: null, maxValue: o.maxValue || 0 };
    };
    const decorated = entryOf({ seed: 'links-decorated', maxValue: 150e6, national: [{ from: 19, to: 24, apps: 40, goals: 18 }], plan: [
        ['santos'], ['santos'], ['benfica', { extra: { mgr: 'A. Manager' } }], ['benfica', { t: ['league'], extra: { pos: 1, of: 18 } }],
        ['chelsea'], ['chelsea', { t: ['continental_primary'], a: ['ballon_dor'], goals: 35, extra: { bdo: 1 } }],
        ['chelsea', { t: ['world_cup'], extra: { bdo: 2, runs: [['continental_primary', cont('chelsea'), 'Runner-up']] } }], ['real-madrid', { t: ['league'], a: ['ballon_dor'], extra: { bdo: 1 } }],
        ['real-madrid'], ['santos', { apps: 20, goals: 5 }]] });
    const m = T.wikiArticle(decorated, { others: [] });
    const flat = (runs) => runs.map(r => (typeof r === 'string' ? r : r.a || r.b || '')).join('');
    const allText = m.lead.map(flat).join('\n') + '\n' + m.sections.flatMap(s => s.blocks.filter(b => b.p).map(b => flat(b.p))).join('\n');
    ok(!/undefined|null|NaN|\[object|\bthe the\b|\s,|\s\.|\(\)|\b1 (goals|appearances|seasons)\b/.test(allText), 'no broken words in the prose', allText.match(/.{30}(undefined|null|NaN|the the|\s,|\s\.).{10}/));
    const leadLinks = m.lead.flatMap(p => p.filter(r => r && r.to));
    ok(leadLinks.some(r => r.to === "award:Ballon d'Or" && r.a === "Ballon d'Or"), 'the Ballon d’Or is linked in the lead', leadLinks.map(r => r.to));
    const bodyRuns = m.sections.flatMap(s => s.blocks.filter(b => b.p).flatMap(b => b.p));
    const ballonLinks = bodyRuns.filter(r => r && r.to === "award:Ballon d'Or");
    ok(ballonLinks.length === 1 && (allText.match(/Ballon d'Or/g) || []).length >= 3, 'in the body it is linked once, at its first mention', ballonLinks.length);
    const leadKeys = leadLinks.map(r => r.to);
    ok(new Set(leadKeys).size === leadKeys.length, 'nothing linked twice in the lead', leadKeys);
    const bodyKeys = bodyRuns.filter(r => r && r.to).map(r => r.to);
    ok(new Set(bodyKeys).size === bodyKeys.length, 'nothing linked twice in the body', bodyKeys);
    ok(['club:santos', 'club:benfica', 'club:chelsea', 'club:real-madrid', 'nation:Brazil'].every(k => bodyKeys.indexOf(k) >= 0) &&
        bodyKeys.some(k => k.startsWith('comp:' + lg('benfica'))), 'clubs, competitions and the national team are linked', bodyKeys);
    ok(allText.indexOf('A. Manager') < 0 || bodyKeys.indexOf('person:A. Manager') >= 0, 'a manager, when named, is a link');
    ok(/He won the Ballon d'Or in 2032 and 2034/.test(flat(m.lead[0])), 'the lead names the Ballon d’Or years, as the seasons say', flat(m.lead[0]));
    ok(/won 40 caps for Brazil and scored 18 goals/.test(allText) && /348|\d+ goals in \d+ appearances/.test(allText), 'numbers come from the career');
    const total = decorated.seasonList.reduce((s, x) => s + x.goals, 0), totalApps = decorated.seasonList.reduce((s, x) => s + x.apps, 0);
    ok(allText.indexOf(total + ' goals in ' + totalApps + ' appearances') >= 0, 'the lead’s club record is the sum of the seasons', total + '/' + totalApps);
    ok(/reached the final of the .+, which ended in defeat/.test(allText) && /finished second in the voting for the Ballon d'Or/.test(allText), 'a lost final and a Ballon d’Or place from the saved season');
    ok(/Early life/.test(m.sections[0].title) && m.sections.some(s => s.title === 'Legacy') && /€150 million/.test(allText), 'early life first, a legacy for a decorated career, the peak value');
    ok(JSON.stringify(T.wikiArticle(decorated, { others: [] }).lead) === JSON.stringify(m.lead), 'the same career always reads the same');
    const twin = T.wikiArticle(Object.assign({}, decorated, { seed: 'links-other-seed' }), { others: [] });
    const twinText = twin.lead.map(flat).join('\n') + twin.sections.flatMap(s => s.blocks.filter(b => b.p).map(b => flat(b.p))).join('\n');
    ok(twinText !== allText, 'the same facts under another seed read differently');

    // A long career: 24 seasons at 12 clubs
    const ids = ['arsenal', 'chelsea', 'liverpool', 'everton', 'fulham', 'leeds', 'santos', 'benfica', 'real-madrid', 'celtic', 'aberdeen', 'hibernian'];
    const long = T.wikiArticle(entryOf({ seed: 'links-long', age0: 16, plan: ids.flatMap((id, k) => [[id, k % 3 === 0 ? { t: ['league'] } : {}], [id]]) }), { others: [] });
    const longParas = long.sections.flatMap(s => s.blocks.filter(b => b.p));
    const clubPart = long.sections.slice(long.sections.findIndex(s => s.title === 'Club career') + 1);
    ok(clubPart.slice(0, clubPart.findIndex(s => s.level === 2)).length === 12 && longParas.every(b => flat(b.p).split(/\. /).length <= 8), 'a long career: a section a club, short paragraphs', longParas.length);
    ok(/and \w+ other clubs/.test(long.lead.map(flat).join(' ')), 'the lead names a few clubs and counts the rest', long.lead.map(flat)[1]);

    // ---- Sparse careers ----
    const bare = T.wikiArticle({ seed: 'links-bare', name: 'Ñúñez-Øyvind', position: 'GK' }, {});
    ok(bare.lead.length === 1 && bare.sections.every(s => ['Early life', 'Club career', 'Style of play', 'Legacy'].indexOf(s.title) < 0) && /played as a goalkeeper/.test(flat(bare.lead[0])),
        'no seasons and no country: one lead paragraph, no early life, no made-up career', bare.sections.map(s => s.title));
    const short = T.wikiArticle(entryOf({ seed: 'links-short', age0: 16, plan: [['arsenal', { apps: 3, goals: 0 }]] }), { others: [] });
    const shortText = short.sections.flatMap(s => s.blocks.filter(b => b.p).map(b => flat(b.p))).join(' ');
    ok(!short.sections.some(s => s.title === 'Legacy' || s.title === 'International career') && /three appearances/.test(shortText) && !/Ballon|trophy|won the/.test(shortText),
        'a one-season career: no legacy, no honours invented', shortText);
    const oldSave = T.wikiArticle({ seed: 'links-old', name: 'Old', country: 'Brazil', code: 'BRA', position: 'CM', stints: [{ teamId: 'santos', club: name('santos'), from: 18, to: 19, seasons: 2, won: {} }] }, {});
    ok(oldSave.sections.some(s => s.title === 'Club career') && !/\d+ goals in \d+/.test(oldSave.sections.flatMap(s => s.blocks.filter(b => b.p).map(b => flat(b.p))).join(' ')),
        'an old save without numbers: a career, no numbers claimed');

    // ---- The early life ----
    const life = (o) => T.wikiEarlyLife(Object.assign({ name: 'Silva', seed: 'life-1', country: 'Brazil', code: 'BRA', birth: { y: 2009, m: 5, d: 3 },
        firstClub: { teamId: 'santos', club: name('santos') }, firstAge: 16, keeper: false, position: 'ST' }, o));
    ok(JSON.stringify(life({})) === JSON.stringify(life({})), 'the same seed, the same early life');
    const variants = new Set(Array.from({ length: 24 }, (_, i) => JSON.stringify(life({ seed: 'life-' + i }).paragraphs)));
    ok(variants.size >= 20, 'different seeds, different early lives', variants.size);
    const brazil = life({});
    const lifeText = brazil.paragraphs.map(flat).join(' ');
    ok(brazil.city && T.WIKI_PLACES.BRA.indexOf(brazil.city) >= 0 && brazil.paragraphs[0].some(r => r.to === 'place:' + brazil.city + ', Brazil'), 'born in a real city of his country, a red link', brazil.city);
    ok(brazil.youth.teamId === 'santos' && brazil.paragraphs[2].some(r => r.to === 'club:santos') && /contract with them at 16/.test(lifeText), 'the academy is the first club’s, signed at the first season’s age');
    ok(!/moved to/.test(lifeText), 'a club at home: no move abroad');
    const abroad = life({ firstClub: { teamId: 'benfica', club: name('benfica') } });
    ok(/moved to Portugal to join the youth academy of Benfica|moved to .+ to join the youth academy/.test(abroad.paragraphs.map(flat).join(' ')) && abroad.youth.abroad, 'a first club abroad: he moved there as a teenager');
    const nowhere = life({ country: 'Atlantis', code: 'ATL' });
    ok(!nowhere.city && !nowhere.paragraphs[0].some(r => r && r.to && r.to.startsWith('place:')), 'a country without a city list: no city made up', flat(nowhere.paragraphs[0]));
    const noCountry = life({ country: '', code: '' });
    ok(!/ in ,|born in\s*[,.]/.test(noCountry.paragraphs.map(flat).join(' ')) && !noCountry.city, 'no country at all: no birthplace', flat(noCountry.paragraphs[0]));
    const keeperLife = Array.from({ length: 12 }, (_, i) => flat(life({ seed: 'gk-' + i, keeper: true, position: 'GK' }).paragraphs[1])).join(' ');
    ok(!/as a winger|as a striker/.test(keeperLife), 'a goalkeeper is never said to have played on the wing');
    ok(T.wikiEarlyLife({ name: 'X' }) === null, 'no seed: no early life');
    const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
    const joinAges = [];
    for (let i = 0; i < 30; i++) for (const [club, first] of [['santos', 16], ['benfica', 16], ['santos', 13], ['benfica', 13]]) {
        const para = life({ seed: 'join-' + i, firstAge: first, firstClub: { teamId: club, club: name(club) } }).paragraphs.map(flat).find(t => /academy/.test(t));
        const word = ((para || '').match(new RegExp('(?:age of|[Aa]t) (\\d+|' + WORDS.join('|') + ')\\b')) || [])[1] || '';
        const age = /^\d+$/.test(word) ? Number(word) : WORDS.indexOf(word.toLowerCase());
        if (!(age > 0 && age < first)) joinAges.push(first + ': ' + para);
    }
    ok(!joinAges.length, 'he always joins the academy before his first senior season', joinAges.slice(0, 2));

    // ---- Links that open pages ----
    const others = [entryOf({ seed: 'links-twin', name: 'Costa', plan: [['benfica', { t: ['league'] }]] })];
    const art = T.buildWikiArticle(decorated, { others: others });
    doc.body.appendChild(art);
    const linksIn = [...art.querySelectorAll('a[data-wiki-to]')];
    ok(linksIn.length > 40 && linksIn.every(a => a.getAttribute('href').startsWith('#')), 'every link is a real link', linksIn.length);
    const red = linksIn.filter(a => a.classList.contains('c99w-new'));
    ok(red.length && red.every(a => /^(place|person|missing|tab):/.test(a.dataset.wikiTo) && / \(page does not exist\)$/.test(a.title || ' (page does not exist)')), 'red links are pages that don’t exist', red.map(a => a.dataset.wikiTo));
    const click = (a) => a.dispatchEvent(new h.win.MouseEvent('click', { bubbles: true, cancelable: true }));
    const before = h.win.location.href;
    const ballon = art.querySelector('.c99w-body > p a[data-wiki-to="award:Ballon d\'Or"]');
    click(ballon);
    ok(art.querySelector('h1').textContent === "Ballon d'Or" && /is an individual award/.test(art.textContent) && h.win.location.href === before, 'the Ballon d’Or link opens its page here');
    ok([...art.querySelectorAll('.c99w-body li')].some(li => /Ferreira/.test(li.textContent) && /2032, 2034/.test(li.textContent)), 'its page lists the winner and the years');
    click(art.querySelector('[data-wiki-back]'));
    ok(art.querySelector('h1').textContent === 'Ferreira', 'back returns to the article');
    ok(art.querySelector('a[data-wiki-to="award:Ballon d\'Or"]').classList.contains('c99w-visited'), 'a visited page’s links turn purple');
    for (const key of [...new Set(linksIn.map(a => a.dataset.wikiTo))]) {
        const a = [...art.querySelectorAll('a[data-wiki-to]')].find(x => x.dataset.wikiTo === key);
        if (!a) continue;
        let threw = null;
        try { click(a); } catch (e) { threw = e; }
        const fine = !threw && art.querySelector('h1').textContent.length > 0 && art.querySelector('.c99w-page');
        if (!fine) ok(false, 'link opens: ' + key, threw);
        const back = art.querySelector('[data-wiki-back]');
        if (back) click(back);
    }
    ok(art.querySelector('h1').textContent === 'Ferreira', 'every link opens a page, and back always comes home');
    click(art.querySelector('a.c99w-new[data-wiki-to^="place:"]'));
    ok(art.querySelector('.c99w-noarticle') && /There is no article called/.test(art.textContent), 'a red link opens a “no article” page');
    click(art.querySelector('[data-wiki-back]'));
    click(art.querySelector('.c99w-editsection a'));
    ok(/^Editing /.test(art.querySelector('h1').textContent), 'an edit link explains there is nothing to edit');
    click(art.querySelector('[data-wiki-back]'));
    click(art.querySelector('a[data-wiki-to="club:chelsea"]'));
    ok(art.querySelector('h1').textContent === name('chelsea') && /Hall of Fame players/.test(art.textContent), 'a club page');
    click(art.querySelector('[data-wiki-back]'));
    art.remove();
    // Another saved career: its own window in the Hall of Fame, or the same window from the save prompt
    let opened = null;
    const hofArt = T.buildWikiArticle(others[0], { others: [decorated, others[0]], openEntry: (e) => { opened = e; } });
    doc.body.appendChild(hofArt);
    click(hofArt.querySelector('a[data-wiki-to="club:benfica"]'));
    click([...hofArt.querySelectorAll('a[data-wiki-to="player:links-decorated"]')][0]);
    ok(opened === decorated, 'in the Hall of Fame, another player’s link opens his own window');
    hofArt.remove();
    const promptArt = T.buildWikiArticle(others[0], { others: [decorated] });
    doc.body.appendChild(promptArt);
    click(promptArt.querySelector('a[data-wiki-to="club:benfica"]'));
    click(promptArt.querySelector('a[data-wiki-to="player:links-decorated"]'));
    ok(promptArt.querySelector('h1').textContent === 'Ferreira' && promptArt.querySelector('.c99w-infobox'), 'elsewhere it opens his article in the same window');
    promptArt.remove();

    // ---- The medal: Wikipedia's "Winner" row, and the browser's own tooltips in the article ----
    T.showHofCareer(decorated);
    let modal = doc.getElementById('copero99-modal');
    const medalCell = modal.querySelector('.c99w-medal-cell');
    ok(medalCell && /Winner/.test(medalCell.textContent) && !medalCell.querySelector('[title]'), 'the medal row says Winner, with no tooltip');
    const abbr = modal.querySelector('.c99-wiki abbr[title]');
    abbr.dispatchEvent(new h.win.Event('pointerover', { bubbles: true }));
    await h.wait(50);
    const tip = doc.getElementById('copero99-tip');
    ok(abbr.hasAttribute('title') && !abbr.dataset.c99Tip && !(tip && tip.classList.contains('show')), 'no Copero-style tip inside the article', tip && tip.textContent);
    T.closeModal();

    // ---- "View in Hall of Fame" on the end-of-career prompt ----
    const buttons = () => [...doc.querySelectorAll('#copero99-modal .btn-row button')].map(b => b.textContent);
    const start = T.hof().length;
    T.askHofSave(h.page.state);
    ok(JSON.stringify(buttons()) === JSON.stringify(['Save career', 'View in Hall of Fame', 'Not now']), 'the prompt: Save career, View in Hall of Fame, Not now', buttons());
    ok(/"View in Hall of Fame" saves it as well/.test(doc.querySelector('#copero99-modal .modal-note').textContent), 'the prompt says the view button saves too');
    [...doc.querySelectorAll('#copero99-modal button')].find(b => b.textContent === 'View in Hall of Fame').click();
    modal = doc.getElementById('copero99-modal');
    ok(T.hof().length === start + 1 && T.hof().some(e => e.seed === String(h.page.state.seed)), 'an unsaved career is saved first');
    ok(modal && modal.getAttribute('aria-label') === 'Hall of Fame' && [...modal.querySelectorAll('button')].some(b => b.textContent === 'Delete career') && modal.querySelector('.c99-wiki'),
        'then it opens as the Hall of Fame shows it');
    T.askHofSave(h.page.state);
    [...doc.querySelectorAll('#copero99-modal button')].find(b => b.textContent === 'View in Hall of Fame').click();
    ok(T.hof().length === start + 1 && doc.getElementById('copero99-modal').getAttribute('aria-label') === 'Hall of Fame', 'already saved: no second copy, it just opens');
    T.closeModal();
    T.askHofSave(h.page.state);
    [...doc.querySelectorAll('#copero99-modal button')].find(b => b.textContent === 'Not now').click();
    ok(!doc.getElementById('copero99-modal') && T.hof().length === start + 1, 'Not now still closes without saving');
    // Other themes: the same three buttons under the Icon card
    T.ui().theme = 'copero';
    const fresh = career({ seed: 'links-icon', club: 'arsenal', age: 30, seasons: 4 });
    T.askHofSave(fresh);
    ok(doc.querySelector('#copero99-modal .icard') && buttons().join('|') === 'Save career|View in Hall of Fame|Not now', 'the Icon card prompt has the button too');
    [...doc.querySelectorAll('#copero99-modal button')].find(b => b.textContent === 'View in Hall of Fame').click();
    ok(T.hof().some(e => e.seed === 'links-icon') && doc.querySelector('#copero99-modal .hofc'), 'and opens the Hall of Fame career view');
    T.closeModal();
    T.ui().theme = 'wikipedia';

    // ---- The season facts saved for the prose ----
    const story = T.hofStory(h.page.state, 0, h.page.state.seasons[0], 'UEFA');
    ok(story && Object.keys(story).every(k => ['pos', 'of', 'runs', 'bdo', 'mgr'].indexOf(k) >= 0), 'a season’s story keeps only its known facts', story);
    const junk = T.wikiArticle(entryOf({ seed: 'links-junk', plan: [['arsenal', { extra: { runs: [['x'], 'bad', null, ['cup', 'FA Cup', 'Runner-up']], bdo: 'n/a', pos: 'x' } }]] }), {});
    ok(junk.seasons[0].runs.length === 1 && junk.seasons[0].bdo === null && junk.seasons[0].pos === null, 'bad saved facts are dropped, not shown');
    done();
})();
