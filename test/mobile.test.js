// Phones: Copero's career totals shown on small screens too, the season table on a touch screen (rows big enough to
// tap, the whole row opens its season, names in full on hover), and the worst-case late career
// (test/fixtures/late-career.js) through our windows with nothing cut from them. The layout itself (sizes, nothing
// cut off on screen) is checked on the real page by dev/tools/mobile.js: jsdom has no layout.
const { ready, boot, career, checks } = require('./boot');
const { gameFile } = require('./game');
const { lateCareer } = require('./fixtures/late-career');

const store = () => ({ copero99_config: JSON.stringify({ configVersion: 6 }), copero99_ui: JSON.stringify({ tab: 'ovr', themePicked: true }) });
const touchScreen = (q) => ({ matches: /pointer:\s*coarse/.test(q), media: q, addEventListener() {}, removeEventListener() {} });

// Copero's season table as its page draws it: a scrolling box, a list, twelve rows (age pill, then the club's name)
function seasonTable(doc, names) {
    const box = doc.createElement('div');
    box.className = 'min-h-0 flex-1 overflow-y-auto';
    const list = box.appendChild(doc.createElement('div'));
    list.className = 'grid';
    for (let i = 0; i < 12; i++) {
        const row = list.appendChild(doc.createElement('div'));
        row.className = 'career-history-row';
        const inner = row.appendChild(doc.createElement('div'));
        inner.className = 'relative z-10 flex';
        inner.appendChild(doc.createElement('div')).textContent = String(16 + 2 * i);
        const club = inner.appendChild(doc.createElement('div'));
        const name = club.appendChild(doc.createElement('span'));
        name.className = 'min-w-0 truncate';
        name.textContent = names[i % names.length];
    }
    doc.querySelector('[data-career-phase] section').appendChild(box);
    return list;
}

(async () => {
    await ready();
    const { ok, done } = checks();
    const game = await gameFile();

    // 1. The career totals: Copero hides them below 768px ("hidden md:flex"); our phone rule shows that row and only it
    const hidden = [...game.matchAll(/className:"(hidden md:flex[^"]*)"/g)].map(m => m[1]);
    const totalsClass = hidden.find(c => /items-center w-full/.test(c));
    ok(hidden.length === 2 && totalsClass, 'Copero hides two things on phones: the totals row and the trophy case', hidden);
    ok(/children:s\.appearances[\s\S]{0,400}tabular-nums/.test(game.slice(game.indexOf(totalsClass))), 'the totals row has the label and number classes our rule sizes');
    {
        const h = boot({ state: career({ seed: 'mobile-totals', age: 20, seasons: 4 }), store: store() });
        await h.wait(1200);
        const doc = h.win.document;
        const css = [...doc.querySelectorAll('style')].map(s => s.textContent).join('\n');
        // (a stylesheet a browser can't read in full drops rules without a word: jsdom refuses the whole sheet)
        ok([...doc.querySelectorAll('style')].every(s => s.sheet && s.sheet.cssRules.length > 0), 'every stylesheet of ours reads in full');
        const rule = css.match(/@media \(max-width: 767\.98px\) \{\s*([^{]+?)\s*\{ display: flex;/);
        ok(rule, 'a phone-only rule turns a row of Copero\'s on');
        if (rule) {
            const header = doc.querySelector('[data-career-phase] section');
            const totals = header.appendChild(doc.createElement('div'));
            totals.className = totalsClass;
            const trophies = header.appendChild(doc.createElement('div'));
            trophies.className = hidden.find(c => c !== totalsClass);
            ok(totals.matches(rule[1]), 'the rule finds Copero\'s totals row', rule[1]);
            ok(!trophies.matches(rule[1]), 'and not the trophy case');
        }
    }

    // 2. The season table on a touch screen: every row at least 28px (the box scrolls), the whole row opens its season
    {
        const names = ['Club Profesional y Formativo Liga Deportiva Universitaria de Portoviejo', 'Arsenal'];
        const h = boot({ state: career({ seed: 'mobile-touch', age: 30, seasons: 14 }), store: store(), matchMedia: touchScreen });
        const list = seasonTable(h.win.document, names);
        await h.wait(1500);
        ok(/^repeat\(12, 28\.0px\)$/.test(list.style.gridTemplateRows), 'touch: rows never shorter than 28px', list.style.gridTemplateRows);
        ok(list.parentElement.classList.contains('c99-scrolls'), 'touch: the table scrolls');
        const ages = [...list.querySelectorAll('[data-c99-period]')];
        ok(ages.length >= 5 && ages.every(a => a.getAttribute('role') === 'button' && a.tabIndex === 0), 'played rows: their age is a button', ages.length);
        const name = list.querySelector('.truncate');
        ok(name.title === names[0], 'a cut-short club name is in full on hover', name.title);
        ages[ages.length - 1].dispatchEvent(new h.win.MouseEvent('click', { bubbles: true }));
        const sheet = h.win.document.getElementById('copero99-modal');
        ok(sheet && sheet.querySelector('.c99-sheet-hero'), 'a tap on a row opens its season');

        // A club card's (i): its hover texts in a window, and the card itself is not picked
        const doc = h.win.document;
        const card = doc.body.appendChild(doc.createElement('button'));
        let picked = false;
        card.addEventListener('click', () => { picked = true; });
        card.innerHTML = '<span class="c99-card-role" title="Starter: plays most games"></span><div class="c99-card-rep"><span title="League: 4 of 5."></span><span class="c99-card-info" data-team="arsenal">i</span></div>';
        card.querySelector('.c99-card-info').dispatchEvent(new h.win.MouseEvent('click', { bubbles: true }));
        const tips = doc.querySelector('#copero99-modal .c99-card-tips');
        ok(!picked && tips && /Starter/.test(tips.textContent) && /League: 4 of 5/.test(tips.textContent), 'card (i): shows the tips without picking the card', { picked, text: tips && tips.textContent });

        // A mouse: Copero's own rows are left as they are
        const m = boot({ state: career({ seed: 'mobile-touch', age: 30, seasons: 14 }), store: store() });
        const mouseList = seasonTable(m.win.document, names);
        await m.wait(1500);
        ok(mouseList.style.gridTemplateRows === '' && !mouseList.parentElement.classList.contains('c99-scrolls'), 'mouse: Copero\'s rows untouched', mouseList.style.gridTemplateRows);
    }

    // 3. The worst case: a career to 45 at the clubs with the longest names, every trophy, the most goals
    {
        const late = lateCareer(career({ seed: 'mobile-late', club: 'arsenal', age: 30, seasons: 14, ovr: 85 }));
        ok(late.seasons.length === 29 && late.seasons[late.seasons.length - 1].age === 44 && late.totals.goals >= 1000, 'the fixture: 29 seasons to age 44, four-figure totals', { n: late.seasons.length, goals: late.totals.goals });
        const big = lateCareer(career({ seed: 'x', age: 30, seasons: 14 }), { total: 9999999 });
        ok(['appearances', 'goals', 'assists', 'cleanSheets', 'goalsConceded'].every(k => big.totals[k] === 9999999), 'the fixture: every total set to one big number on request');
        const h = boot({ state: late, store: store() });
        await h.wait(1500);
        h.win.document.querySelector('[data-pick="boost"]').click();
        await h.wait(3500);
        const T = h.T;
        const doc = h.win.document;
        const state = T.career();
        const last = state.seasons[state.seasons.length - 1];
        const lastPeriod = Math.max(...state.seasons.map(s => Number(s.periodIndex) || 0));
        const timed = (open) => { const t = Date.now(); open(); return Date.now() - t; };

        const seasonMs = timed(() => T.openSeasonSheet(state, lastPeriod));
        const hero = doc.querySelector('#copero99-modal .c99-sheet-who b');
        ok(hero && hero.textContent === T.gameData.teams[last.teamId].name && hero.textContent.length > 30, 'season window: the club\'s whole long name', hero && hero.textContent);
        T.closeModal();

        const ballonMs = timed(() => T.openBallonSheet(state));
        const votes = [...doc.querySelectorAll('#copero99-modal .c99-vote')];
        ok(votes.length === state.seasons.length && votes.every(v => v.querySelector('.c99-vote-club').textContent.trim()), 'Ballon d\'Or: a row for every season, each with its club', votes.length);
        T.closeModal();

        const historyMs = timed(() => T.openPlaceHistory(state));
        ok(doc.querySelector('#copero99-modal .c99-places-view'), 'season history opens');
        T.closeModal();

        T.askHofSave(state);
        const card = doc.querySelector('#copero99-modal .icard-name');
        const surname = card && card.textContent;
        ok(card && card.style.getPropertyValue('--c99-len') === String(surname.length) && surname.length > 30, 'Icon card: the whole long name, sized by its length', surname);
        const shirt = doc.querySelector('#copero99-modal .icard textPath');
        const printed = shirt && shirt.parentNode.getAttribute('font-size');
        ok(shirt && shirt.textContent === state.player.lastName.toUpperCase() && Number(printed) < 78, 'shirt: the whole long name, printed smaller', { text: shirt && shirt.textContent, printed });
        T.closeModal();

        // (jsdom is slower than a phone's browser: these only catch a window that got much slower with a long career)
        ok(seasonMs < 1500 && ballonMs < 1500 && historyMs < 1500, 'the windows open quickly with 29 seasons', { seasonMs, ballonMs, historyMs });
    }
    done();
})();
