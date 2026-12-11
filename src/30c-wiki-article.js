    // ========================================================================
    // Wikipedia theme: the article drawn (30b works out what it says, 30d where its links go)
    // ========================================================================

    // The Wikipedia theme shows a finished career as an article in place of the Icon card (the save window and the
    // Hall of Fame view)
    const wikiTheme = () => ui.theme === 'wikipedia';
    let wikiInstances = 0;
    // Pages opened this session: links to them turn purple, like a visited link on Wikipedia
    const wikiVisited = new Set();
    // The pages behind the tabs, the edit links and "Categories": there is nothing to edit or discuss
    function wikiNotice(key, title) {
        const notices = {
            'tab:talk': null,
            'tab:edit': ['Editing ' + title, 'This article is written from the saved career, so it can’t be edited. Every new career gets an article of its own.'],
            'tab:history': ['Revision history of "' + title + '"', 'This article has a single revision: the one written from the saved career.'],
            'tab:tools': ['Tools', 'There are no page tools here. The links in the article open pages for the clubs, competitions, awards, countries and players it names.'],
            'help:Category': ['Help:Category', 'Categories group articles on the same subject. Each category at the foot of an article lists the Hall of Fame careers in it.']
        };
        const found = notices[key];
        return found ? { title: found[0], lead: [[found[1]]], sections: [], categories: [], notice: true } : null;
    }
    /**
     * The article for a Hall of Fame entry, as a page element. Its links open other pages in the same window (back with
     * the link at the top); a link with no page is red and opens a "no article" page. options: others (the Hall of
     * Fame), openEntry(entry) (another saved career's link opens that career's own window), and wikiArticle's now / active.
     */
    function buildWikiArticle(entry, options) {
        const opts = options || {};
        const others = Array.isArray(opts.others) ? opts.others : [];
        const ctx = { entries: [entry].concat(others), current: entry };
        const article = wikiArticle(entry, opts);
        const home = 'player:' + entry.seed;
        // Every id carries the article's own prefix: two articles on one page never share one
        const prefix = 'c99w' + (++wikiInstances);
        const idOf = (name) => prefix + '-' + name;
        const root = el('div', 'c99-wiki');
        root.setAttribute('lang', 'en');
        const trail = [];
        let shown = null;

        const show = (key, model) => {
            shown = { key: key, model: model };
            wikiVisited.add(key);
            const page = wikiDrawPage(model, { prefix: prefix, idOf: idOf, ctx: ctx, back: trail.length ? trail[trail.length - 1].model.title : '' });
            const old = root.querySelector('.c99w-page');
            if (old) old.replaceWith(page);
            else root.appendChild(page);
            root.scrollTop = 0;
            if (old) page.querySelector('h1').focus({ preventScroll: true });
        };
        const open = (key) => {
            // The Article / Read tab of a note or a missing page: back to the page it belongs to
            if (key === 'tab:article') {
                const previous = trail.pop();
                if (previous) show(previous.key, previous.model);
                return;
            }
            // Another saved career in the Hall of Fame: its own window (with its own Delete button)
            const other = key.startsWith('player:') && key !== home && typeof opts.openEntry === 'function' && others.find(e => 'player:' + e.seed === key);
            if (other) {
                wikiVisited.add(key);
                return opts.openEntry(other);
            }
            const title = shown.model.title;
            const model = key === home ? article : wikiNotice(key, title) || wikiPage(key, ctx) ||
                { title: key === 'tab:talk' ? 'Talk:' + title : key.slice(key.indexOf(':') + 1).replace(/^(place|person):/, ''), missing: true, lead: [], sections: [], categories: [] };
            trail.push(shown);
            show(key, model);
        };
        root.addEventListener('click', (e) => {
            const a = e.target.closest && e.target.closest('a');
            if (!a || !root.contains(a)) return;
            if (a.dataset.wikiTo) {
                e.preventDefault();
                return open(a.dataset.wikiTo);
            }
            if (a.hasAttribute('data-wiki-back')) {
                e.preventDefault();
                const previous = trail.pop();
                if (previous) show(previous.key, previous.model);
                return;
            }
            // In-page links scroll the article's own window, not the page behind (and leave Copero's address alone)
            if (!(a.getAttribute('href') || '').startsWith('#' + prefix + '-')) return;
            const target = root.querySelector('[id="' + a.getAttribute('href').slice(1) + '"]');
            if (!target) return;
            e.preventDefault();
            const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (target.scrollIntoView) target.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
            if (target.tabIndex < 0 || target.tagName === 'LI') target.focus({ preventScroll: true });
            const inline = a.closest('.c99w-toc-inline');
            if (inline) inline.open = false;
        });
        show(home, article);
        return root;
    }
    /**
     * One page: an article (wikiArticle, with infobox, tables and references), an entity's page (wikiPage: a lead and
     * lists), or a page that doesn't exist (missing). env: idOf, ctx (whether a link's page exists), back (the title the
     * back link returns to, '' on the first page).
     */
    function wikiDrawPage(model, env) {
        const idOf = env.idOf;
        // A link: a real link to its page; red when there is none, purple once visited
        const link = (text, key) => {
            const a = el('a', 'c99w-a', text);
            a.href = '#' + key.slice(key.indexOf(':') + 1).replace(/\s+/g, '_');
            a.dataset.wikiTo = key;
            if (!key.startsWith('tab:') && !key.startsWith('help:') && !wikiHasPage(key, env.ctx)) {
                a.classList.add('c99w-new');
                a.title = text + ' (page does not exist)';
            } else if (wikiVisited.has(key)) a.classList.add('c99w-visited');
            return a;
        };
        // Citations: numbered in the order they first appear, each use with its own id for the list's backlinks
        const order = [];
        const uses = {};
        const cite = (key) => {
            if (!(key in uses)) {
                uses[key] = 0;
                order.push(key);
            }
            const number = order.indexOf(key) + 1;
            const sup = el('sup', 'c99w-ref');
            sup.id = idOf('cite_ref-' + number + '-' + uses[key]++);
            const a = el('a');
            a.href = '#' + idOf('cite_note-' + number);
            a.append(el('span', 'c99w-bracket', '['), String(number), el('span', 'c99w-bracket', ']'));
            sup.appendChild(a);
            return sup;
        };
        const runs = (node, list) => {
            for (const part of list) {
                if (!part) continue;
                if (typeof part === 'string') node.append(part);
                else if ('b' in part) node.appendChild(el('b', '', part.b));
                else if ('a' in part) node.appendChild(link(part.a, part.to || 'missing:' + part.a));
                else if ('ref' in part) node.appendChild(cite(part.ref));
            }
            return node;
        };
        const numberCell = (value) => (value === null || value === undefined ? '—' : wikiNumber(value));

        const page = el('div', 'c99w-page');
        const toc = el('nav', 'c99w-toc');
        toc.setAttribute('aria-label', 'Contents');
        page.appendChild(toc);
        const main = el('div', 'c99w-main');
        page.appendChild(main);

        // Title and the tabs under it (each opens its page: the article, or a note that there is nothing to edit)
        const header = el('header', 'c99w-header');
        const h1 = el('h1', 'c99w-h1', model.title);
        h1.id = idOf('top');
        h1.tabIndex = -1;
        header.appendChild(h1);
        const tabs = el('nav', 'c99w-tabs');
        tabs.setAttribute('aria-label', 'Page');
        const tabGroup = (items) => {
            const group = el('div', 'c99w-tabgroup');
            for (const [name, key, selected] of items) {
                const tab = group.appendChild(selected ? el('span', 'c99w-tab selected', name) : link(name, key));
                tab.classList.add('c99w-tab');
                if (key === 'tab:talk') tab.classList.add('c99w-new');
            }
            return group;
        };
        const reading = !model.missing && !model.notice;
        tabs.append(tabGroup([['Article', 'tab:article', reading], ['Talk', 'tab:talk', false]]),
            tabGroup([['Read', 'tab:article', reading], ['Edit', 'tab:edit', false], ['View history', 'tab:history', false], ['Tools', 'tab:tools', false]]));
        header.appendChild(tabs);
        main.appendChild(header);

        const body = el('div', 'c99w-body');
        main.appendChild(body);
        body.appendChild(el('div', 'c99w-sitesub', 'From Wikipedia, the free encyclopedia'));
        if (env.back) {
            const back = el('div', 'c99w-backline');
            const a = el('a', 'c99w-a', '← Back to ' + env.back);
            a.href = '#';
            a.setAttribute('data-wiki-back', '');
            back.appendChild(a);
            body.appendChild(back);
        }
        if (model.missing) {
            const box = body.appendChild(el('div', 'c99w-noarticle'));
            box.setAttribute('role', 'note');
            box.appendChild(el('p', '', 'There is no article called "' + model.title + '" yet.'));
            box.appendChild(el('p', '', 'Pages exist for the careers in the Hall of Fame and for the clubs, competitions, awards, countries and national teams they name.'));
        }
        if (model.hatnote) {
            const note = el('div', 'c99w-hatnote', model.hatnote.text);
            note.setAttribute('role', 'note');
            note.appendChild(link(model.hatnote.link, 'player:' + model.hatnote.entry.seed));
            note.append('.');
            body.appendChild(note);
        }
        if (model.infobox) body.appendChild(wikiInfobox(model, env.prefix, runs, cite, numberCell, link));
        for (const paragraph of model.lead) body.appendChild(runs(el('p'), paragraph));

        // The contents box inside the article, for narrow windows (the sidebar's is hidden there)
        const inlineToc = el('details', 'c99w-toc-inline');
        if (model.sections.length) {
            inlineToc.appendChild(el('summary', '', 'Contents'));
            body.appendChild(inlineToc);
        }

        for (const section of model.sections) {
            const heading = el('div', 'c99w-heading c99w-heading' + section.level);
            const h = el('h' + section.level, '', section.title);
            h.id = idOf(section.anchor || section.title.replace(/\s+/g, '_'));
            h.tabIndex = -1;
            heading.appendChild(h);
            const edit = el('span', 'c99w-editsection');
            edit.appendChild(link('edit', 'tab:edit')).setAttribute('aria-label', 'Edit section: ' + section.title);
            heading.appendChild(edit);
            body.appendChild(heading);
            for (const block of section.blocks) {
                if (block.p) body.appendChild(runs(el('p'), block.p));
                else if (block.list) {
                    const list = el('ul');
                    for (const item of block.list) list.appendChild(runs(el('li'), item));
                    body.appendChild(list);
                } else if (block.table === 'club') body.appendChild(wikiClubTable(model, link, cite, numberCell));
                else if (block.table === 'national') body.appendChild(wikiNationalTable(model, link, cite, numberCell));
                else if (block.honours) {
                    for (const group of model.honours) {
                        const title = el('p');
                        const b = el('b');
                        if (group.key === 'individual') b.textContent = group.title;
                        else b.appendChild(link(group.title, group.key === 'nation' ? 'nation:' + group.title : group.key));
                        title.appendChild(b);
                        body.appendChild(title);
                        const list = el('ul');
                        const teamId = group.key.startsWith('club:') ? group.key.slice(5) : '';
                        group.items.forEach((item, k) => {
                            const li = el('li');
                            const key = group.key === 'individual' ? 'award:' + item.name : wikiCompKey(item.name, teamId, item.key);
                            li.append(link(item.name, key), ': ' + item.years.join(', '));
                            if (k === group.items.length - 1) li.appendChild(cite('honours'));
                            list.appendChild(li);
                        });
                        body.appendChild(list);
                    }
                } else if (block.refs) body.appendChild(wikiReferences(model, order, uses, idOf));
                else if (block.links) {
                    const list = el('ul');
                    for (const [href, text] of block.links) {
                        const a = el('a', 'c99w-external', text);
                        a.href = href;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        list.appendChild(el('li')).appendChild(a);
                    }
                    body.appendChild(list);
                }
            }
        }

        // Categories, at the foot like Wikipedia's
        if (model.categories.length) {
            const cats = el('div', 'c99w-catlinks');
            cats.appendChild(link('Categories', 'help:Category'));
            cats.append(': ');
            const catList = el('ul');
            for (const name of model.categories) catList.appendChild(el('li')).appendChild(link(name, 'cat:' + name));
            cats.appendChild(catList);
            body.appendChild(cats);
        }

        // Contents: the sidebar and the narrow box share one list builder; every link goes to a heading on this page
        const tocList = () => {
            const top = el('ul', 'c99w-toc-list');
            const item = (href, number, text) => {
                const li = el('li', 'c99w-toc-item');
                const a = el('a');
                a.href = '#' + href;
                if (number) a.appendChild(el('span', 'c99w-tocnum', number));
                a.appendChild(el('span', 'c99w-toctext', text));
                li.appendChild(a);
                return li;
            };
            top.appendChild(item(idOf('top'), '', '(Top)'));
            const parents = [top];
            for (const section of model.sections) {
                const depth = section.level - 2;
                const li = item(idOf(section.anchor || section.title.replace(/\s+/g, '_')), section.number || '', section.title);
                li.classList.add('c99w-toc-level' + section.level);
                let list = parents[depth];
                if (!list) list = parents[depth] = parents[depth - 1].lastChild.appendChild(el('ul'));
                list.appendChild(li);
                parents[depth + 1] = null;
                parents.length = depth + 1;
            }
            return top;
        };
        toc.appendChild(el('div', 'c99w-toc-title', 'Contents'));
        toc.appendChild(tocList());
        if (model.sections.length) inlineToc.appendChild(tocList());
        return page;
    }
    // The infobox: name, kit, personal information, senior career*, international career‡, medal record and the footnote
    function wikiInfobox(model, prefix, runs, cite, numberCell, link) {
        const box = model.infobox;
        const table = el('table', 'c99w-infobox');
        table.appendChild(el('caption', 'c99w-ib-title', box.name));
        const tbody = el('tbody');
        table.appendChild(tbody);
        const row = () => tbody.appendChild(el('tr'));
        const header = (text) => {
            const th = row().appendChild(el('th', 'c99w-ib-header', text));
            th.colSpan = 4;
            return th;
        };
        if (box.kit) {
            const cell = row().appendChild(el('td', 'c99w-ib-image'));
            cell.colSpan = 4;
            const kit = el('div', 'c99w-kitbox');
            kit.setAttribute('role', 'img');
            kit.setAttribute('aria-label', box.kit.alt);
            kit.appendChild(kitSvg(box.kit.entity, box.kit.name, box.kit.number));
            cell.appendChild(kit);
            cell.appendChild(el('div', 'c99w-ib-caption', box.kit.caption));
        }
        if (box.personal.length) {
            header('Personal information');
            for (const [label, value] of box.personal) {
                const tr = row();
                const th = tr.appendChild(el('th', 'c99w-ib-label', label));
                th.scope = 'row';
                const td = tr.appendChild(runs(el('td', 'c99w-ib-data'), value));
                td.colSpan = 3;
            }
        }
        // Senior career and International career: Years | Team | Apps | (Gls), each row's numbers right-aligned
        const careerRows = (title, rows, total, appsTitle, goalsTitle) => {
            header(title);
            const head = row();
            head.appendChild(el('th', 'c99w-ib-label', 'Years')).scope = 'row';
            head.appendChild(el('td', 'c99w-ib-data a')).appendChild(el('b', '', 'Team'));
            const abbr = (text, full) => {
                const a = el('abbr', '', text);
                a.title = full;
                return a;
            };
            head.appendChild(el('td', 'c99w-ib-data b')).appendChild(el('b')).appendChild(abbr('Apps', appsTitle));
            const gls = head.appendChild(el('td', 'c99w-ib-data c')).appendChild(el('b'));
            gls.append('(', abbr('Gls', goalsTitle), ')');
            for (const r of rows) {
                const tr = row();
                const th = tr.appendChild(el('th', 'c99w-ib-label'));
                th.scope = 'row';
                th.appendChild(el('span', 'c99w-normal', r.years));
                const team = tr.appendChild(el('td', 'c99w-ib-data a'));
                if (r.loan) team.append('→ ');
                team.appendChild(r.team ? link(r.team, 'nation:' + r.team) : link(r.club, 'club:' + r.teamId));
                if (r.loan) team.append(' (loan)');
                tr.appendChild(el('td', 'c99w-ib-data b', numberCell(r.apps)));
                tr.appendChild(el('td', 'c99w-ib-data c', '(' + numberCell(r.goals) + ')'));
            }
            if (total) {
                const tr = row();
                tr.appendChild(el('th', 'c99w-ib-label', 'Total')).scope = 'row';
                tr.appendChild(el('td', 'c99w-ib-data a'));
                tr.appendChild(el('td', 'c99w-ib-data b', numberCell(total.apps)));
                tr.appendChild(el('td', 'c99w-ib-data c', '(' + numberCell(total.goals) + ')'));
            }
        };
        if (box.senior.length) careerRows('Senior career*', box.senior, box.total, 'Appearances', 'Goals');
        if (box.national.length) careerRows('International career‡', box.national, null, 'Caps', 'Goals');
        if (box.medals) {
            const head = header('');
            head.classList.add('c99w-medal-head');
            head.append('Medal record');
            const toggle = el('button', 'c99w-toggle', 'show');
            toggle.type = 'button';
            toggle.setAttribute('aria-expanded', 'false');
            head.appendChild(toggle);
            const holder = row();
            holder.hidden = true;
            const cell = holder.appendChild(el('td', 'c99w-medals'));
            cell.colSpan = 4;
            toggle.id = prefix + '-medals-toggle';
            toggle.setAttribute('aria-controls', prefix + '-medals');
            holder.id = prefix + '-medals';
            toggle.addEventListener('click', () => {
                holder.hidden = !holder.hidden;
                toggle.textContent = holder.hidden ? 'show' : 'hide';
                toggle.setAttribute('aria-expanded', String(!holder.hidden));
            });
            const medals = cell.appendChild(el('table', 'c99w-medal-table'));
            const line = (text, className) => {
                const th = medals.appendChild(el('tr')).appendChild(el('th', className, text));
                th.colSpan = 2;
            };
            line("Men's football", 'c99w-medal-sport');
            line('Representing ' + box.medals.country, 'c99w-medal-sport');
            for (const item of box.medals.items) {
                line(item.name, 'c99w-medal-comp');
                for (const year of item.years) {
                    // Wikipedia's {{Medal|W}} row: the medal and the word "Winner", then the year
                    const tr = medals.appendChild(el('tr'));
                    const first = tr.appendChild(el('td', 'c99w-medal-cell'));
                    first.appendChild(el('span', 'c99w-medal')).setAttribute('aria-hidden', 'true');
                    first.append(' Winner');
                    tr.appendChild(el('td', '', year));
                }
            }
        }
        if (box.senior.length || box.national.length) {
            const below = row().appendChild(el('td', 'c99w-ib-below'));
            below.colSpan = 4;
            if (box.senior.length) {
                below.append('* Club appearances and goals in all competitions, correct as of ' + box.asOf);
                below.appendChild(cite('club'));
            }
            if (box.national.length) {
                if (box.senior.length) below.appendChild(el('br'));
                below.append('‡ National team caps and goals, correct as of ' + box.asOf);
                below.appendChild(cite('national'));
            }
        }
        return table;
    }
    // A wikitable that scrolls on its own when it is wider than the article
    function wikiTable(captionText, cite, key) {
        const scroll = el('div', 'c99w-scroll');
        scroll.tabIndex = 0;
        const table = scroll.appendChild(el('table', 'c99w-wikitable'));
        const caption = table.appendChild(el('caption', '', captionText));
        caption.appendChild(cite(key));
        scroll.setAttribute('aria-label', captionText);
        scroll.setAttribute('role', 'region');
        return [scroll, table];
    }
    const wikiCell = (tag, text, span) => {
        const cell = el(tag, '', text);
        for (const key of Object.keys(span || {})) cell[key] = span[key];
        return cell;
    };
    // Club statistics: one block a club (a loan its own), each season a row, a Total for clubs of 2+ seasons, then the career
    function wikiClubTable(model, link, cite, numberCell) {
        const [scroll, table] = wikiTable('Appearances and goals by club and season', cite, 'club');
        const thead = table.appendChild(el('thead'));
        const top = thead.appendChild(el('tr'));
        top.append(wikiCell('th', 'Club', { rowSpan: 2 }), wikiCell('th', 'Season', { rowSpan: 2 }), wikiCell('th', 'League'), wikiCell('th', 'Total', { colSpan: 2 }));
        thead.appendChild(el('tr')).append(wikiCell('th', 'Division'), wikiCell('th', 'Apps'), wikiCell('th', 'Goals'));
        const tbody = table.appendChild(el('tbody'));
        for (const block of model.blocks) {
            const totals = block.seasons.length > 1;
            block.seasons.forEach((s, k) => {
                const tr = tbody.appendChild(el('tr'));
                if (k === 0) {
                    const club = tr.appendChild(wikiCell('th', undefined, { rowSpan: block.seasons.length + (totals ? 1 : 0) }));
                    club.scope = 'rowgroup';
                    club.appendChild(link(block.club, 'club:' + block.teamId));
                    if (block.loan) club.append(' (loan)');
                }
                const division = s.tier === null || !s.teamId ? '' : trophyName('league', s.teamId, s.tier);
                const divisionCell = wikiCell('td', division ? undefined : '—');
                if (division) divisionCell.appendChild(link(division, wikiCompKey(division, s.teamId, 'league')));
                tr.append(wikiCell('td', wikiSeason(model.year0 + s.i)), divisionCell, wikiCell('td', numberCell(s.apps)), wikiCell('td', numberCell(s.goals)));
            });
            if (totals) {
                tbody.appendChild(el('tr', 'c99w-total')).append(wikiCell('th', 'Total', { colSpan: 2 }),
                    wikiCell('th', numberCell(wikiSum(block.seasons, 'apps'))), wikiCell('th', numberCell(wikiSum(block.seasons, 'goals'))));
            }
        }
        tbody.appendChild(el('tr', 'c99w-total')).append(wikiCell('th', 'Career total', { colSpan: 3 }),
            wikiCell('th', numberCell(wikiSum(model.seasons, 'apps'))), wikiCell('th', numberCell(wikiSum(model.seasons, 'goals'))));
        return scroll;
    }
    // International statistics: the national team, each call-up period a row, then the total
    function wikiNationalTable(model, link, cite, numberCell) {
        const [scroll, table] = wikiTable('Appearances and goals by national team and period', cite, 'national');
        table.appendChild(el('thead')).appendChild(el('tr')).append(wikiCell('th', 'National team'), wikiCell('th', 'Years'), wikiCell('th', 'Apps'), wikiCell('th', 'Goals'));
        const tbody = table.appendChild(el('tbody'));
        model.national.forEach((p, k) => {
            const tr = tbody.appendChild(el('tr'));
            if (k === 0) {
                const team = tr.appendChild(wikiCell('th', undefined, { rowSpan: model.national.length + 1 }));
                team.scope = 'rowgroup';
                team.appendChild(link(model.country, 'nation:' + model.country));
            }
            tr.append(wikiCell('td', p.years), wikiCell('td', numberCell(p.apps)), wikiCell('td', numberCell(p.goals)));
        });
        tbody.appendChild(el('tr', 'c99w-total')).append(wikiCell('th', 'Total'),
            wikiCell('th', numberCell(model.national.reduce((sum, p) => sum + p.apps, 0))), wikiCell('th', numberCell(model.national.reduce((sum, p) => sum + p.goals, 0))));
        return scroll;
    }
    // The reference list: one item a cited source, "^" back to its one citation or "^ a b" to each
    function wikiReferences(model, order, uses, idOf) {
        const list = el('ol', 'c99w-references');
        order.forEach((key, k) => {
            const number = k + 1;
            const li = list.appendChild(el('li'));
            li.id = idOf('cite_note-' + number);
            li.tabIndex = -1;
            const back = li.appendChild(el('span', 'c99w-backlink'));
            const jump = (use, label) => {
                const a = el('a');
                a.href = '#' + idOf('cite_ref-' + number + '-' + use);
                a.setAttribute('aria-label', 'Jump up to citation' + (label ? ' ' + label : ''));
                return a;
            };
            if (uses[key] === 1) {
                const a = back.appendChild(jump(0, ''));
                a.appendChild(el('b', '', '^'));
            } else {
                back.append('^ ');
                for (let use = 0; use < uses[key]; use++) {
                    const letter = String.fromCharCode(97 + use);
                    const a = back.appendChild(jump(use, letter));
                    a.appendChild(el('sup')).appendChild(el('i')).appendChild(el('b', '', letter));
                    back.append(' ');
                }
            }
            li.append(' ');
            li.appendChild(el('span', 'c99w-reftext c99w-placeholder', model.refs[key]));
        });
        return list;
    }
