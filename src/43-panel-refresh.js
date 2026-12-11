    // ========================================================================
    // Keeping the panel up to date
    // ========================================================================

    function updateStatus(state) {
        if (!menuElement) return;
        const m = menuElement;
        setText(m.querySelector('#copero99-count-inj'), stats.injuries + (stats.injuries === 1 ? ' injury' : ' injuries') + ' blocked this career');
        setText(m.querySelector('#copero99-count-sus'), stats.suspensions + (stats.suspensions === 1 ? ' ban' : ' bans') + ' lifted this career');
        // The first season locks the mode and the boost, so their buttons change then
        if (careerStarted() !== lastLocked) refreshLockUI();
        // Adjust this boost left open by an earlier career (the panel outlives a career) would skip its question
        const adjustFold = m.querySelector('#copero99-boost-adjust');
        if (adjustFold.open && stats.picked === 'boost' && !stats.peeked) adjustFold.open = false;
        // The sealed boost card opens when the career ends
        if (boostSealed() !== lastSealed) {
            lastSealed = boostSealed();
            updateCurveControls();
        }
        // Worked out as the season animates in, but shown once it has landed
        if (!animating) {
            const note = m.querySelector('#copero99-boost-note');
            const text = lastBoostNote
                ? (lastBoostSeasons > 1 ? 'Last ' + lastBoostSeasons + ' seasons: ' : 'Last season: ') + lastBoostNote
                : 'After each season, your talent’s effect shows here.';
            if (note.dataset.text !== text) {
                // How a club suits you stands out: a glowing pill, red or green
                note.dataset.text = text;
                note.textContent = '';
                text.split(' · ').forEach((part, i) => {
                    if (i) note.appendChild(document.createTextNode(' · '));
                    const fit = /^not clicking at /.test(part) ? 'bad' : /^thriving at /.test(part) ? 'good' : '';
                    note.appendChild(fit ? el('span', 'c99-fit ' + fit, part) : document.createTextNode(part));
                });
            }
        }

        refreshQuickChips(state);
        renderWorld(worldState());
        refreshPanelCrest(state);
        const blockers = state && state.player ? hofBlockers() : null;
        const check = m.querySelector('#copero99-hof-check');
        const checkText = !blockers ? '' : blockers.length ? '✗ This career can’t go into the Hall of Fame: ' + blockers.join(', ')
            : '✓ This ' + (stats.picked === 'boost' ? 'Copero99' : 'Classic') + ' career can go into the Hall of Fame';
        if (check.textContent !== checkText) {
            check.textContent = checkText;
            check.classList.toggle('no', !!blockers && blockers.length > 0);
        }
        put(m.querySelector('#copero99-hof-save'), 'hidden', !hofSavable(state));
        // Only a word while there's no career: the panel's own boxes say the rest
        if (!state || !state.player) {
            setText(m.querySelector('#copero99-status'), 'Waiting for a career…');
            return;
        }

        const player = state.player;
        const age = player.age || 16;
        const mode = currentMode();
        // A new career (back to the pick) or a pick changes what the Career tab shows; updateMenuUI comes back here
        const shown = mode || (vanillaCareer() ? 'vanilla' : null);
        if (shown !== lastMode) {
            lastMode = shown;
            if (!shown) ui.tab = 'ovr';
            updateMenuUI();
            return;
        }
        setText(m.querySelector('#copero99-status'), '');
        const lockSig = JSON.stringify(lockStatus);
        if (lockSig !== lastLockSig) {
            lastLockSig = lockSig;
            renderLocks();
        }

        if (age !== lastAge) {
            lastAge = age;
            recordHistory(age, rawOvr.seed === String(state.seed) && age in rawOvr.ages ? rawOvr.ages[age] : player.overall, player.overall);
            renderPreview();
        }
    }
    function updateMenuUI() {
        if (!menuElement) return;
        const m = menuElement;

        const tab = TABS.indexOf(ui.tab) >= 0 ? ui.tab : 'ovr';
        m.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        m.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('active', p.dataset.panel === tab));

        const mode = currentMode();
        const sandbox = isSandbox(mode);
        m.querySelector('#copero99-pick').style.display = mode ? 'none' : '';
        m.querySelector('#copero99-mode-area').style.display = mode ? '' : 'none';
        // The picked mode as one badge
        const badge = m.querySelector('#copero99-mode-badge');
        badge.classList.toggle('boost', mode === 'boost');
        badge.classList.toggle('sandbox', sandbox);
        const badgeHtml = mode ? icon(mode === 'boost' ? 'rocket' : 'gamepad') + '<b>' + (mode === 'boost' ? 'Career' : 'Sandbox') + '</b><span>Set for this career</span>' + icon('lock') : '';
        if (badge.innerHTML !== badgeHtml) badge.innerHTML = badgeHtml;
        // Inside Sandbox: Planned curve or Always 99
        m.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
        m.querySelector('#copero99-mode-hint').textContent = mode ? MODE_HINTS[mode] : '';
        m.querySelector('#copero99-boost-box').style.display = mode === 'boost' ? '' : 'none';
        m.querySelector('#copero99-sandbox-box').style.display = sandbox ? '' : 'none';
        m.querySelector('#copero99-age-box').style.display = mode === 'age' ? '' : 'none';
        m.querySelectorAll('[data-style]').forEach(b => b.classList.toggle('active', b.dataset.style === config.boostStyle));
        m.querySelectorAll('[data-tier]').forEach(b => b.classList.toggle('active', b.dataset.tier === config.boostTier));
        m.querySelectorAll('[data-perk]').forEach(b => b.classList.toggle('active', hasPerk(b.dataset.perk)));
        m.querySelectorAll('[data-role]').forEach(b => b.classList.toggle('active', b.dataset.role === config.boostRole));
        m.querySelectorAll('[data-sperk]').forEach(b => b.classList.toggle('active', config.sandboxPerks.indexOf(b.dataset.sperk) >= 0));
        m.querySelectorAll('[data-srole]').forEach(b => b.classList.toggle('active', b.dataset.srole === config.sandboxRole));
        refreshLockUI();
        if (tab === 'hof') renderHofList();

        m.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = !!config[cb.dataset.key];
        });
        m.querySelectorAll('input[data-curve]').forEach(input => {
            input.value = config.customCurve[parseInt(input.dataset.curve, 10)];
        });

        renderLocks();
        updateCurveControls();
        dockChart();
        // The status line names the mode, so refresh it now instead of on the next pass
        updateStatus(currentState);
    }
    // After the first season the boost is set for the career; a career without a pick by then is Vanilla
    function refreshLockUI() {
        const m = menuElement;
        const locked = careerStarted();
        lastLocked = locked;
        const reroll = m.querySelector('#copero99-reroll-boost');
        const left = rerollsLeft();
        put(reroll, 'disabled', locked || !left);
        // The dice carries how many rerolls are left (1 free one; unlimited once Adjust this boost was opened)
        const html = locked ? icon('lock') + 'Locked' : '<span class="reroll-dice">' + icon('dice') + '<i>' + (left === Infinity ? '∞' : left) + '</i></span>Reroll';
        if (reroll.innerHTML !== html) reroll.innerHTML = html;
        setTip(reroll, locked ? 'Your talent can only be rerolled before your first season'
            : left === Infinity ? 'Roll a new talent, as often as you like (you opened Adjust this talent)'
                : left ? 'Your one free reroll: the career still counts for the Hall of Fame' : 'Free reroll used. Adjust this talent allows more, but the career then can’t go into the Hall of Fame');
        m.querySelectorAll('#copero99-boost-adjust input, #copero99-boost-adjust button').forEach(input => put(input, 'disabled', locked));
        m.querySelector('#copero99-adjust-lock').style.display = locked ? '' : 'none';
        const warn = m.querySelector('#copero99-reroll-warn');
        warn.textContent = left === Infinity ? 'Unlimited rerolls: you opened Adjust this talent.' : left ? '1 free reroll: the career still counts for the Hall of Fame.'
            : 'Free reroll used. More come with Adjust this talent (no Hall of Fame).';
        warn.style.display = locked ? 'none' : '';
        // Vanilla (picked, or no pick by the first season): a calm card instead of greyed-out choices
        const late = vanillaCareer();
        m.querySelectorAll('[data-pick]').forEach(b => put(b, 'disabled', locked));
        m.querySelector('#copero99-pick-choose').style.display = late ? 'none' : '';
        m.querySelector('#copero99-pick-late').style.display = late ? '' : 'none';
    }
    // The club you play for (from the moment you choose a move), faded: in Vanilla in the empty space at the end of the
    // Career tab (fading in again for every new club), in Boost and Sandbox fainter, behind the Career tab
    function refreshPanelCrest(state) {
        const box = menuElement.querySelector('#copero99-panel-crest');
        const club = state ? clubLogo(playingFor()) : null;
        const behind = !!club && !!currentMode();
        menuElement.classList.toggle('c99-crest-behind', behind);
        if (behind) menuElement.style.setProperty('--c99-crest', 'url(' + JSON.stringify(club) + ')');
        const src = vanillaCareer() ? club : null;
        put(box, 'hidden', !src);
        if (!src || box.dataset.src === src) return;
        box.dataset.src = src;
        box.style.backgroundImage = 'url(' + JSON.stringify(src) + ')';
        box.classList.remove('c99-in');
        void box.offsetWidth; // restarts the fade
        box.classList.add('c99-in');
    }
    // The potential the way a scout would put it: a 5-wide range that holds it, placed by the career's seed so the exact number can't be worked out
    function potentialRange() {
        const state = liveState || currentState;
        const below = hashText(String(state ? state.seed : '') + ':potential') % 5;
        const high = Math.min(CURVE_MAX_OVR, config.boostCap - below + 4);
        return (high - 4) + '–' + high;
    }
    /**
     * The boost card (a scouting report), style buttons, sliders and chart:
     * the part of the menu that changes while a slider is being dragged.
     */
    function updateCurveControls() {
        const m = menuElement;
        const story = activeScenario();
        m.querySelectorAll('[data-scenario]').forEach(b => b.classList.toggle('active', b.dataset.scenario === story));
        m.querySelector('#copero99-scenario-desc').textContent = story ? SCENARIOS[story].line : (config.useCustomCurve ? 'Your own curve.' : 'Your own curve, from the sliders.') + ' A story sets everything below for that kind of career; you can still change anything after, even mid-career.';

        const tier = currentTier();
        const style = currentStyle();
        const name = m.querySelector('#copero99-boost-name');
        // Sealed: the scouts' notes and nothing else (no numbers), opened when the career ends (or by Adjust this talent)
        const sealed = boostSealed();
        m.querySelector('.boost-card').classList.toggle('sealed', sealed);
        name.textContent = sealed ? 'Scouting report' : tier.name;
        name.className = 'boost-name' + (sealed ? '' : ' tier-text ' + tier.colour);
        m.querySelector('#copero99-boost-rarity').textContent = sealed ? 'Sealed until your career ends' : tierRarity(tier);
        const desc = m.querySelector('#copero99-boost-desc');
        desc.textContent = sealed ? '' : tier.blurb;
        if (sealed) {
            const notes = desc.appendChild(el('ul', 'boost-notes'));
            for (const line of scoutReport(currentState)) notes.appendChild(el('li', '', line));
        }
        put(m.querySelector('#copero99-boost-seal'), 'hidden', !sealed);
        for (const id of ['tiles', 'style', 'chips']) put(m.querySelector('#copero99-boost-' + id), 'hidden', sealed);
        // A goalkeeper's goals and assists sliders are his clean sheets and goals conceded
        const keeper = keeperOnScreen();
        for (const [key, words] of [['boostGoals', keeper ? ['Clean sheets', 'More or fewer clean sheets than Copero gives.'] : null],
            ['boostAssists', keeper ? ['Goals conceded', 'Plus: fewer goals conceded than Copero gives. Minus: more.'] : null]]) {
            const slider = m.querySelector('input[data-key="' + key + '"]').closest('.slider');
            const [label, desc] = words || BOOST_SLIDERS.find(row => row[0] === key).slice(1, 3);
            slider.querySelector('.slider-top span').textContent = label;
            slider.querySelector('.slider-desc').textContent = desc;
        }

        // Two numbers: where the career starts and roughly how high the boost takes it (the exact potential and the peak
        // age stay hidden, so the career can still surprise)
        const tiles = m.querySelector('#copero99-boost-tiles');
        tiles.textContent = '';
        for (const [label, value, tip] of [['Start', GAME_START_OVR + startTalent(), 'Your OVR at 16'],
            ['Potential', potentialRange(), 'Somewhere in this range: gains are boosted up to it, then slow down. A ' + tier.name + ' usually peaks around ' + tier.peak]]) {
            const tile = el('div');
            tile.title = tip;
            tile.appendChild(el('b', '', String(value)));
            tile.appendChild(el('span', '', label));
            tiles.appendChild(tile);
        }
        const styleLine = m.querySelector('#copero99-boost-style');
        styleLine.textContent = '';
        styleLine.appendChild(el('b', '', style.name + ': '));
        styleLine.appendChild(document.createTextNode(style.blurb));
        const chips = m.querySelector('#copero99-boost-chips');
        chips.textContent = '';
        for (const key of config.boostPerks) {
            const chip = el('span', '', PERKS[key].name);
            chip.title = PERKS[key].help;
            chips.appendChild(chip);
        }
        // Playing traits with their rolled amount (a bad one in red)
        for (const [key, value] of statTraits()) {
            const [, traitName, help] = statTrait(key, value, keeperOnScreen());
            const chip = el('span', value < 0 ? 'bad' : '', traitName + ' ' + signed(value) + '%');
            chip.title = help;
            chips.appendChild(chip);
        }
        // Character traits with their rolled amount (a bad one in red)
        for (const [key, value] of characterTraits()) {
            const [, traitName, help] = characterTrait(key, value);
            const chip = el('span', value < 0 ? 'bad' : '', traitName);
            chip.title = help;
            chips.appendChild(chip);
        }
        // The role trait (the club cards show its step)
        const roleTrait = ROLE_TRAITS[config.boostRole];
        if (roleTrait) {
            const chip = el('span', roleTrait.step < 0 ? 'bad' : '', roleTrait.name);
            chip.title = roleTrait.help;
            chips.appendChild(chip);
        }

        for (const [key, , , show] of ALL_SLIDERS) {
            const input = m.querySelector(`input[type="range"][data-key="${key}"]`);
            // Rewriting the value of the slider being dragged can make it stick
            if (input.value !== String(config[key])) input.value = config[key];
            m.querySelector(`[data-out="${key}"]`).textContent = show(config[key]);
        }
        renderPreview();
    }

