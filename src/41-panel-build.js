    // ========================================================================
    // Building the panel (with all its CSS)
    // ========================================================================

    function switchHtml(key) {
        return `<span class="switch"><input type="checkbox" data-key="${key}"><span></span></span>`;
    }
    function sliderRow([key, label, desc, , step]) {
        const extra = key === 'variance'
            ? '<button class="mini-btn" id="copero99-reroll" type="button" title="Pick a new random pattern">Shuffle</button>'
            : '';
        return `
            <div class="slider">
                <div class="slider-top"><span>${label}</span>${extra}<b data-out="${key}"></b></div>
                <div class="slider-desc">${desc}</div>
                <input type="range" data-key="${key}" min="${LIMITS[key][0]}" max="${LIMITS[key][1]}" step="${step || 1}">
            </div>`;
    }
    /**
     * Changes one number setting and keeps related ones consistent, so the
     * sliders always show what the formula really does (the decline never
     * starts before the peak, the floor is never above the best OVR).
     */
    function setNumberOption(key, value) {
        if (!Number.isFinite(value)) return;
        config[key] = clamp(Math.round(value), LIMITS[key][0], LIMITS[key][1]);
        if (key === 'peakAge' && config.declineStartAge < config.peakAge) {
            config.declineStartAge = clamp(config.peakAge, LIMITS.declineStartAge[0], LIMITS.declineStartAge[1]);
        }
        if (key === 'declineStartAge' && config.peakAge > config.declineStartAge) {
            config.peakAge = config.declineStartAge;
        }
        if (key === 'peakOverall' && config.minOverall > config.peakOverall) {
            config.minOverall = config.peakOverall;
        }
        if (key === 'minOverall' && config.peakOverall < config.minOverall) {
            config.peakOverall = config.minOverall;
        }
        // Only the curve's own numbers are part of a career style (not the boost or the offers); moving one puts the
        // curve back on the sliders
        if (SLIDERS.some(([curveKey]) => curveKey === key)) {
            config.preset = 'custom';
            config.useCustomCurve = false;
        }
        // Only the numbers and chart are redrawn while dragging; saving waits for the release
        updateCurveControls();
    }
    function createMenu() {
        if (menuElement) return;

        const style = document.createElement('style');
        style.textContent = `
@include panel.css
@include wiki.css
        `;
        document.head.appendChild(style);

        const scenarioChips = Object.keys(SCENARIOS)
            .map(key => `<button type="button" class="chip" data-scenario="${key}">${SCENARIOS[key].name}</button>`)
            .join('');

        const styleChips = Object.keys(BOOST_STYLES)
            .map(key => `<button type="button" class="chip" data-style="${key}" title="${BOOST_STYLES[key].blurb}">${BOOST_STYLES[key].icon} ${BOOST_STYLES[key].name}</button>`)
            .join('');
        const tierChips = Object.keys(BOOST_TIERS)
            .map(key => `<button type="button" class="chip tier-chip ${BOOST_TIERS[key].colour}" data-tier="${key}" title="${BOOST_TIERS[key].blurb}"><span class="tier-text ${BOOST_TIERS[key].colour}">${BOOST_TIERS[key].name}</span></button>`)
            .join('');
        const perkChips = Object.keys(PERKS)
            .map(key => `<button type="button" class="chip" data-perk="${key}" title="${PERKS[key].help}">${PERKS[key].icon} ${PERKS[key].name}</button>`)
            .join('');
        const sandboxPerkChips = SANDBOX_PERKS
            .map(key => `<button type="button" class="chip" data-sperk="${key}" title="${PERKS[key].help}">${PERKS[key].icon} ${PERKS[key].name}</button>`)
            .join('');
        const sandboxRoleChips = '<button type="button" class="chip" data-srole="" title="Copero’s own role for your OVR at every club">None</button>' + Object.keys(ROLE_TRAITS)
            .map(key => `<button type="button" class="chip" data-srole="${key}" title="${ROLE_TRAITS[key].help}">${ROLE_TRAITS[key].icon} ${ROLE_TRAITS[key].name}</button>`)
            .join('');
        const roleChips = '<button type="button" class="chip" data-role="" title="Copero’s own role for your OVR at every club">None</button>' + Object.keys(ROLE_TRAITS)
            .map(key => `<button type="button" class="chip" data-role="${key}" title="${ROLE_TRAITS[key].help}">${ROLE_TRAITS[key].icon} ${ROLE_TRAITS[key].name}</button>`)
            .join('');

        const menu = document.createElement('div');
        menu.id = 'copero99-menu';
        menu.innerHTML = `
            <div class="box" role="complementary" aria-label="Copero99">
            <div class="head">
                <span class="logo-tile">${icon('trophy')}</span>
                <div class="head-text">
                    <h2 class="title poppins-semibold">Copero99</h2>
                    <div class="status-line"><span id="copero99-status">Waiting for a career…</span></div>
                </div>
                <button class="icon-btn" id="copero99-gear" type="button" title="Settings" aria-label="Settings">${icon('settings')}</button>
                <button class="close-tile" id="copero99-hide" type="button" title="Close (Alt+Shift+C)" aria-label="Close">${icon('close')}</button>
                <div class="settings-pop" id="copero99-settings" hidden>
                    <div class="pop-title">Settings</div>
                    <button class="pop-item" id="copero99-look" type="button"><span class="pop-icon" style="--tile: #f472b6">${icon('palette')}</span><span class="pop-text"><b>Theme &amp; font</b><small>Colours and font for the whole page</small></span>${icon('chevron')}</button>
                    <button class="pop-item" id="copero99-history" type="button"><span class="pop-icon" style="--tile: #38bdf8">${icon('history')}</span><span class="pop-text"><b>Season history</b><small>Your OVR at every age</small></span>${icon('chevron')}</button>
                    <label class="pop-item"><span class="pop-icon" style="--tile: #facc15">${icon('bell')}</span><span class="pop-text"><b>Pop-up messages</b><small>Short notes in the bottom corner</small></span>${switchHtml('notifications')}</label>
                    <div class="pop-sep"></div>
                    <button class="pop-item" id="copero99-export" type="button"><span class="pop-icon" style="--tile: #34d399">${icon('save')}</span><span class="pop-text"><b>Save settings</b><small>Copy them as text, to back them up</small></span>${icon('chevron')}</button>
                    <button class="pop-item" id="copero99-import" type="button"><span class="pop-icon" style="--tile: #60a5fa">${icon('folder')}</span><span class="pop-text"><b>Load settings</b><small>Paste settings you saved</small></span>${icon('chevron')}</button>
                    <button class="pop-item" id="copero99-reset" type="button"><span class="pop-icon" style="--tile: #f87171">${icon('reset')}</span><span class="pop-text"><b>Reset settings</b><small>Back to the defaults</small></span>${icon('chevron')}</button>
                    <button class="pop-item" id="copero99-inspect" type="button"><span class="pop-icon" style="--tile: #a78bfa">${icon('search')}</span><span class="pop-text"><b>Inspect data</b><small>Raw career data, for troubleshooting</small></span>${icon('chevron')}</button>
                </div>
            </div>

            <div class="tabs">
                <button type="button" data-tab="ovr">${icon('gauge')}Overview</button>
                <button type="button" data-tab="hof">${icon('trophy')}Hall of Fame</button>
            </div>

            <div class="body">
                <section class="panel" data-panel="ovr">
                    <div id="copero99-pick">
                        <div id="copero99-pick-choose">
                            <div class="label">Choose how this career plays</div>
                            <div class="pick-cards">
                                <button type="button" class="pick-card boost" data-pick="boost">${icon('rocket')}<b>Career</b><span>Rolled talent: a level, a career style and perks. Copero plays it out. Counts for the Hall of Fame.</span></button>
                                <button type="button" class="pick-card sandbox" data-pick="sandbox">${icon('gamepad')}<b>Sandbox</b><span>Set your own OVR, club offers, protection and more. It’s just for fun, so it can’t go into the Hall of Fame.</span></button>
                                <button type="button" class="pick-card vanilla" data-pick="vanilla">${icon('leaf')}<b>Classic</b><span>Copero as it is, except that you can turn down a loan. Counts for the Hall of Fame.</span></button>
                            </div>
                            <div class="hint lock-note">${icon('lock')}Your choice holds for the whole career. No choice by the first season means Classic. Copero achievements only count in Classic careers.</div>
                        </div>
                        <div class="late-card" id="copero99-pick-late">
                            <b>Classic career</b>
                            <span>Copero decides everything in this career, and it can go into the Hall of Fame.</span>
                            <small>Want Career or Sandbox? Choose one before your next career’s first season.</small>
                        </div>
                    </div>

                    <div id="copero99-mode-area">
                    <div class="mode-badge" id="copero99-mode-badge"></div>
                    <div class="hint" id="copero99-mode-hint"></div>

                    <div id="copero99-boost-box">
                        <div class="boost-card">
                            <div class="boost-card-top">
                                <span class="boost-seal" id="copero99-boost-seal" aria-hidden="true">${icon('scroll')}</span>
                                <div class="boost-title">
                                    <b class="boost-name" id="copero99-boost-name"></b>
                                    <div class="boost-rarity" id="copero99-boost-rarity"></div>
                                </div>
                                <button class="reroll" id="copero99-reroll-boost" type="button"></button>
                            </div>
                            <div class="boost-desc" id="copero99-boost-desc"></div>
                            <div class="boost-tiles c99-group" id="copero99-boost-tiles"></div>
                            <div class="boost-style" id="copero99-boost-style"></div>
                            <div class="boost-chips c99-group" id="copero99-boost-chips"></div>
                            <div class="boost-last" id="copero99-boost-note"></div>
                        </div>
                        <div class="hint boost-warn" id="copero99-reroll-warn"></div>
                        <details class="fold" id="copero99-boost-adjust">
                            <summary>Adjust this talent</summary>
                            <div class="fold-body">
                                <div class="hint lock-note" id="copero99-adjust-lock" style="margin-top: 0;">${icon('lock')}Set for this career once its first season is played.</div>
                                <div class="hint" style="margin-top: 0;">Opening this shows your talent’s hidden numbers, so the career can’t go into the Hall of Fame.</div>
                                <div class="label" style="margin-top: 8px;">Level</div>
                                <div class="chips c99-group">${tierChips}</div>
                                <div class="label">Career style</div>
                                <div class="chips c99-group" id="copero99-style-chips">${styleChips}</div>
                                <div class="label">Perks</div>
                                <div class="chips c99-group">${perkChips}</div>
                                <div class="label">Role trait</div>
                                <div class="chips c99-group">${roleChips}</div>
                                <div class="label">Numbers</div>
                                <div class="grid-2">${BOOST_SLIDERS.map(sliderRow).join('')}</div>
                            </div>
                        </details>
                    </div>

                    <div id="copero99-sandbox-box">
                        <div class="label">Your OVR</div>
                        <div class="seg">
                            <button type="button" data-mode="age">Planned curve</button>
                            <button type="button" data-mode="max">Always 99</button>
                        </div>

                        <div id="copero99-age-box">
                            <div class="label">Start from a story</div>
                            <div class="chips">${scenarioChips}</div>
                            <div class="hint" id="copero99-scenario-desc"></div>

                            <div id="copero99-chart-spot">
                                <div class="chart" id="copero99-chart">
                                    <div id="copero99-preview"></div>
                                    <div class="now" id="copero99-now"></div>
                                </div>
                            </div>
                            <div class="hint">Drag across the chart to draw your own curve.</div>
                            <div class="hint" id="copero99-summary"></div>

                            <details class="fold" id="copero99-curve-box">
                                <summary>Set the OVR for each age</summary>
                                <div class="fold-body">
                                    <div class="grid-2" id="copero99-sliders">${SLIDERS.map(sliderRow).join('')}</div>
                                    <div class="hint">Moving a slider puts the curve back on the sliders.</div>
                                    <label class="row">
                                        <div class="row-text">
                                            <div class="row-title">Use my own numbers</div>
                                            <div class="muted">Type an OVR for every age, from 16 to 45.</div>
                                        </div>
                                        ${switchHtml('useCustomCurve')}
                                    </label>
                                    <div class="curve-grid" id="copero99-curve-grid"></div>
                                    <button class="btn wide" id="copero99-curve-fill" type="button">Copy from the sliders</button>
                                </div>
                            </details>
                        </div>

                        <details class="fold freeze protect" id="copero99-protect-box">
                            <summary>${icon('shirt')}<span class="summary-text">Protection<small>Skip injuries and bans, never miss a World Cup, and win every gamble.</small></span></summary>
                            <div class="fold-body">
                                <label class="row">
                                    <div class="row-text">
                                        <div class="row-title">Block injuries</div>
                                        <div class="muted">Injuries cost no OVR and no time on the bench.</div>
                                        <div class="muted" id="copero99-count-inj"></div>
                                    </div>
                                    ${switchHtml('preventInjuries')}
                                </label>
                                <label class="row" title="Not yet seen on a real ban">
                                    <div class="row-text">
                                        <div class="row-title">Block suspensions</div>
                                        <div class="muted">Bans are lifted, so you never sit out.</div>
                                        <div class="muted" id="copero99-count-sus"></div>
                                    </div>
                                    ${switchHtml('preventSuspensions')}
                                </label>
                                <label class="row">
                                    <div class="row-text">
                                        <div class="row-title">Always qualify</div>
                                        <div class="muted">Your country never misses a World Cup. You still need the OVR for a call-up.</div>
                                    </div>
                                    ${switchHtml('forceQualify')}
                                </label>
                                <label class="row">
                                    <div class="row-text">
                                        <div class="row-title">Lucky events</div>
                                        <div class="muted">Every risky choice in Copero’s events turns out well: the extra training pays off, the penalty goes in.</div>
                                    </div>
                                    ${switchHtml('luckyEvents')}
                                </label>
                            </div>
                        </details>

                        <details class="fold freeze offers" id="copero99-offers-box">
                            <summary>${icon('building')}<span class="summary-text">Club offers<small>More clubs, and bigger (or smaller) ones, academy included.</small></span></summary>
                            <div class="fold-body">
                                <label class="row">
                                    <div class="row-text">
                                        <div class="row-title">4 club offers</div>
                                        <div class="muted">One more club in every transfer window, and in the academy.</div>
                                    </div>
                                    ${switchHtml('extraOffer')}
                                </label>
                                ${OFFER_SLIDERS.map(sliderRow).join('')}
                                <label class="row">
                                    <div class="row-text">
                                        <div class="row-title">Realistic retirement</div>
                                        <div class="muted">Retire the way Career players do. From your 30s a Retire card lets you go with a farewell, a last dance or a homecoming. Once you’re past your body’s age, playing on costs OVR, games and offers, and the career only ends by itself after a big fall from your best.</div>
                                    </div>
                                    ${switchHtml('realRetire')}
                                </label>
                                <div class="hint">Changes show on the cards right away. Ready to stop? Press the silver <b>Retire</b> button beside your shirt number.</div>
                            </div>
                        </details>

                        <details class="fold freeze modifiers" id="copero99-mods-box">
                            <summary>${icon('rocket')}<span class="summary-text">Career perks<small>Perks and traits from Career mode, picked by hand.</small></span></summary>
                            <div class="fold-body">
                                <div class="label" style="margin-top: 0;">Perks</div>
                                <div class="chips c99-group">${sandboxPerkChips}</div>
                                <div class="label">Role trait</div>
                                <div class="chips c99-group">${sandboxRoleChips}</div>
                                <div class="label">Playing traits</div>
                                <div class="grid-2">${SANDBOX_SLIDERS.map(sliderRow).join('')}</div>
                                <div class="hint">Talisman also comes by itself to an 88+ player with two good traits or perks, in Career mode too.</div>
                            </div>
                        </details>

                        <details class="fold freeze" id="copero99-locks-box">
                            <summary>${icon('swap')}<span class="summary-text">Switch values<small>Change your market value, shirt number, name and more.</small></span></summary>
                            <div class="fold-body">
                                <ol class="tips">
                                    <li>Tap a quick pick, or search for any value.</li>
                                    <li>Pick the new value and press <b>Switch</b>.</li>
                                </ol>
                                <div id="copero99-locks-list"></div>
                                <div class="chips" id="copero99-lock-quick"></div>
                                <input type="text" class="field" id="copero99-lock-search" placeholder="Search any value, e.g. goals or value" spellcheck="false" autocomplete="off">
                                <div class="lock-results" id="copero99-lock-results"></div>
                                <div class="lock-editor" id="copero99-lock-editor"></div>
                                <div class="hint">Your OVR is set above, so it isn't listed. A switch holds until you remove it with ✕.</div>
                            </div>
                        </details>
                    </div>
                    </div>

                    <button class="btn wide rewind-btn c99-rewind" id="copero99-rewind" type="button" hidden></button>
                    <div class="panel-crest" id="copero99-panel-crest" aria-hidden="true"></div>
                </section>

                <section class="panel" data-panel="hof">
                    <div class="hint" style="margin-top: 0;">Your finished careers. When you retire, a <b>Classic career</b> or a <b>Copero99 career</b> (Career mode as rolled, one free reroll allowed) can be saved here; Sandbox careers can't. Tap a career to open it.</div>
                    <div class="hof-check" id="copero99-hof-check"></div>
                    <button class="btn primary wide" id="copero99-hof-save" type="button" hidden>Save this career to the Hall of Fame</button>
                    <div id="copero99-hof-list"></div>
                    <button class="btn danger wide" id="copero99-hof-clear" type="button">Clear Hall of Fame</button>
                </section>
                <div id="copero99-chart-dock"></div>
            </div>

            <div class="foot"><span>v${VERSION} · by Chirp</span><span>Alt+Shift+C shows or hides</span></div>
            </div>
        `;

        // Custom curve inputs (one per age)
        let cells = '';
        for (let i = 0; i < CURVE_AGES; i++) {
            cells += `<label class="curve-cell"><span>${CURVE_MIN_AGE + i}</span><input type="number" class="field" data-curve="${i}" min="${CURVE_MIN_OVR}" max="${CURVE_MAX_OVR}"></label>`;
        }
        menu.querySelector('#copero99-curve-grid').innerHTML = cells;

        document.body.appendChild(menu);
        menuElement = menu;

        // Wide screens: the Planned curve chart moves into this box under the panel (dockChart, placed by placePanel)
        const below = el('div', 'c99-chart-below c99-own');
        below.id = 'copero99-chart-below';
        below.hidden = true;
        below.appendChild(el('div', 'label', 'Planned curve'));
        document.body.appendChild(below);

        const fab = document.createElement('button');
        fab.id = 'copero99-fab';
        fab.type = 'button';
        fab.className = 'c99-launch';
        fab.innerHTML = gemIcon();
        fab.title = 'Copero99 (Alt+Shift+C)';
        fab.setAttribute('aria-label', 'Copero99');
        fab.hidden = true;
        fab.addEventListener('click', toggleMenu);
        document.body.appendChild(fab);
        fabElement = fab;

        const showSettings = wireHeader(menu);
        wireSettings(menu);
        wireBoost(menu);
        wireTools(menu, showSettings);
        refreshPanel();
        updateMenuUI();
    }
    // The header: the gear menu, closing the panel, Esc and Alt+Shift+C, the tabs, and keeping the panel placed
    function wireHeader(menu) {
        // Gear: a small settings menu that closes when you click anywhere else (or press Esc, or close the panel)
        const gear = menu.querySelector('#copero99-gear');
        const settings = menu.querySelector('#copero99-settings');
        const showSettings = (show) => {
            settings.hidden = !show;
            gear.classList.toggle('active', show);
        };
        menu.querySelector('#copero99-hide').addEventListener('click', () => {
            showSettings(false);
            setMenuVisible(false);
        });
        gear.addEventListener('click', () => showSettings(settings.hidden));
        document.addEventListener('mousedown', (e) => {
            if (!settings.hidden && !settings.contains(e.target) && !gear.contains(e.target)) showSettings(false);
        });
        window.addEventListener('resize', placePanel);
        window.addEventListener('resize', placeFlip);
        menu.querySelector('.body').addEventListener('scroll', dockChart, { passive: true });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modalElement) {
                closeModal();
                return;
            }
            if (e.key === 'Escape' && flip) {
                closeFlip();
                return;
            }
            if (e.key === 'Escape' && !settings.hidden) {
                showSettings(false);
                return;
            }
            if (e.altKey && e.shiftKey && e.code === 'KeyC') {
                e.preventDefault();
                toggleMenu();
            }
        });

        menu.querySelectorAll('[data-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                ui.tab = btn.dataset.tab;
                saveUi();
                updateMenuUI();
            });
        });
        return showSettings;
    }
    // Picking a mode, Sandbox's OVR choice and curve styles, switches, sliders and the planned curve's table
    function wireSettings(menu) {
        // The two big cards: pick Boost or Sandbox for this career
        menu.querySelectorAll('[data-pick]').forEach(btn => {
            btn.addEventListener('click', () => pickMode(btn.dataset.pick));
        });

        // Boost and Sandbox are locked in by the pick; inside Sandbox, Planned curve and Always 99 can swap
        menu.querySelectorAll('[data-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                if (stats.picked !== 'sandbox' || (mode !== 'age' && mode !== 'max')) return;
                config.forceOVR99 = mode === 'max';
                saveConfig();
                // Show the new cheat's OVR on the page now, not half a second later
                mainLoop();
                updateMenuUI();
            });
        });

        menu.querySelectorAll('[data-scenario]').forEach(btn => {
            btn.addEventListener('click', () => applyScenario(btn.dataset.scenario));
        });

        menu.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const key = e.target.dataset.key;
                config[key] = e.target.checked;
                // Settings that aren't part of a career style keep the preset as is
                if (META_KEYS.indexOf(key) === -1) config.preset = 'custom';
                saveConfig();
                updateMenuUI();
            });
        });

        // Sliders update while being dragged and save when let go
        menu.querySelectorAll('input[type="range"][data-key]').forEach(input => {
            input.addEventListener('input', (e) => {
                if (e.target.dataset.key === 'offerQuality') offerRoll++;
                setNumberOption(e.target.dataset.key, parseInt(e.target.value, 10));
            });
            input.addEventListener('change', () => {
                saveConfig();
                updateMenuUI();
            });
        });

        menu.querySelectorAll('input[data-curve]').forEach(input => {
            input.addEventListener('change', (e) => {
                const index = parseInt(e.target.dataset.curve, 10);
                let value = parseInt(e.target.value, 10);
                if (!Number.isFinite(value)) value = config.customCurve[index];
                config.customCurve[index] = clamp(value, CURVE_MIN_OVR, CURVE_MAX_OVR);
                config.preset = 'custom';
                saveConfig();
                updateMenuUI();
            });
        });

        // Drag on the chart to draw the curve: the first touch turns the sliders' curve into your own numbers, then every
        // age the pointer passes over takes the OVR under it (saved when you let go)
        const preview = menu.querySelector('#copero99-preview');
        let drawing = false;
        const drawAt = (e) => {
            const svg = preview.querySelector('svg');
            const at = svg && curveAt(svg, e.clientX, e.clientY);
            if (!at) return;
            config.customCurve[at.age - CURVE_MIN_AGE] = at.ovr;
            renderPreview();
        };
        preview.addEventListener('pointerdown', (e) => {
            if (!config.useCustomCurve) {
                config.customCurve = buildCurve(config);
                config.useCustomCurve = true;
            }
            config.preset = 'custom';
            drawing = true;
            if (preview.setPointerCapture) preview.setPointerCapture(e.pointerId);
            drawAt(e);
            e.preventDefault();
        });
        preview.addEventListener('pointermove', (e) => { if (drawing) drawAt(e); });
        const stop = () => {
            if (!drawing) return;
            drawing = false;
            saveConfig();
            updateMenuUI();
        };
        preview.addEventListener('pointerup', stop);
        preview.addEventListener('pointercancel', stop);

        menu.querySelector('#copero99-curve-fill').addEventListener('click', () => {
            config.customCurve = buildCurve(config);
            saveConfig();
            updateMenuUI();
            toast('Copied the sliders into your table');
        });

        menu.querySelector('#copero99-reroll').addEventListener('click', () => {
            config.varianceSeed = Math.floor(Math.random() * SEED_MAX);
            saveConfig();
            updateMenuUI();
        });
    }
    // The boost card: reroll and Adjust this boost (level, style, role trait, perks), and Sandbox's modifiers
    function wireBoost(menu) {
        // Reroll the boost, only before the first season (once for free; as often as you like after opening Adjust this
        // boost); the pass right after moves the starting OVR and the academy clubs with it. The card shows the new roll
        menu.querySelector('#copero99-reroll-boost').addEventListener('click', () => {
            if (careerStarted() || !rerollsLeft()) return;
            const state = liveState || currentState;
            rollBoost(state && state.player && state.player.nationality);
            if (stats.picked === 'boost') {
                stats.rerolled = true;
                saveStats();
            }
            mainLoop();
            updateMenuUI();
        });

        // Adjust this boost, only before the first season: level (its middle numbers), career style, perks
        const adjust = (change) => {
            if (careerStarted()) return;
            change();
            saveConfig();
            mainLoop();
            updateMenuUI();
        };
        menu.querySelectorAll('[data-tier]').forEach(btn => {
            btn.addEventListener('click', () => adjust(() => {
                const tier = BOOST_TIERS[btn.dataset.tier];
                const middle = ([min, max], step) => min + step * Math.round((max - min) / step / 2);
                config.boostTier = btn.dataset.tier;
                config.boostStart = middle(tier.start, 1) - GAME_START_OVR;
                config.boostCap = middle(tier.cap, 1);
                config.boostGrowth = middle(tier.growth, 5);
                config.boostAbove = middle(tier.above, 5);
                config.boostPeak = clamp(Math.max(tier.peakAge[1] + (currentStyle().peakShift || 0), soonestPeak()), LIMITS.boostPeak[0], LIMITS.boostPeak[1]);
            }));
        });
        menu.querySelectorAll('[data-style]').forEach(btn => {
            btn.addEventListener('click', () => adjust(() => {
                // The peak age moves with the style (a Late Bloomer peaks later)
                const shift = (BOOST_STYLES[btn.dataset.style].peakShift || 0) - (currentStyle().peakShift || 0);
                config.boostPeak = clamp(config.boostPeak + shift, LIMITS.boostPeak[0], LIMITS.boostPeak[1]);
                config.boostStyle = btn.dataset.style;
            }));
        });
        menu.querySelectorAll('[data-role]').forEach(btn => {
            btn.addEventListener('click', () => adjust(() => {
                config.boostRole = btn.dataset.role;
            }));
        });
        // Sandbox modifiers: any time (a Sandbox career never goes into the Hall of Fame)
        const modify = (change) => {
            change();
            saveConfig();
            mainLoop();
            updateMenuUI();
        };
        menu.querySelectorAll('[data-sperk]').forEach(btn => {
            btn.addEventListener('click', () => modify(() => {
                const key = btn.dataset.sperk;
                const on = config.sandboxPerks.indexOf(key) >= 0;
                config.sandboxPerks = SANDBOX_PERKS.filter(p => (p === key ? !on : config.sandboxPerks.indexOf(p) >= 0));
            }));
        });
        menu.querySelectorAll('[data-srole]').forEach(btn => {
            btn.addEventListener('click', () => modify(() => {
                config.sandboxRole = btn.dataset.srole;
            }));
        });
        menu.querySelectorAll('[data-perk]').forEach(btn => {
            btn.addEventListener('click', () => adjust(() => {
                const key = btn.dataset.perk;
                const perks = hasPerk(key) ? config.boostPerks.filter(p => p !== key) : config.boostPerks.concat(key);
                config.boostPerks = Object.keys(PERKS).filter(p => perks.indexOf(p) >= 0);
            }));
        });

        // Adjust this boost shows the hidden numbers (the exact potential, the peak age), so opening it asks first and takes
        // the career out of the Hall of Fame (once looked at, it opens freely)
        const adjustFold = menu.querySelector('#copero99-boost-adjust');
        adjustFold.querySelector('summary').addEventListener('click', (e) => {
            if (adjustFold.open || stats.picked !== 'boost' || stats.peeked) return;
            e.preventDefault();
            const open = () => {
                stats.peeked = true;
                saveStats();
                adjustFold.open = true;
                updateMenuUI();
            };
            // Already out of the Hall of Fame (your own boost, a reroll): nothing to lose, so no question
            if (hofBlockers().length) open();
            else confirmModal('Open Adjust this talent?', 'It breaks the seal on your scouting report and shows the hidden numbers, like your exact potential and the age you peak, and lets you reroll as often as you like. Once you look, this career can’t go into the Hall of Fame.', 'Open it', open, true);
        });
    }
    // The gear menu's tools (inspect, look, history, settings), the Hall of Fame buttons and Switch values
    function wireTools(menu, showSettings) {
        menu.querySelector('#copero99-inspect').addEventListener('click', () => {
            showSettings(false);
            inspectState();
        });
        menu.querySelector('#copero99-look').addEventListener('click', () => {
            showSettings(false);
            showLook();
        });
        menu.querySelector('#copero99-history').addEventListener('click', () => {
            showSettings(false);
            showHistory();
        });
        menu.querySelector('#copero99-hof-save').addEventListener('click', () => {
            if (hofSavable(currentState)) addToHof(buildHofEntry(currentState));
        });
        menu.querySelector('#copero99-hof-clear').addEventListener('click', () => {
            confirmModal('Clear the Hall of Fame?', 'Every saved career will be deleted for good. This can’t be undone.', 'Delete every career', () => {
                hof = [];
                saveHof();
                renderHofList();
                toast('Hall of Fame cleared');
            }, true);
        });

        // Field locks: quick picks and a search box both open the value editor
        const quick = menu.querySelector('#copero99-lock-quick');
        for (const [path, emoji, name] of QUICK_LOCKS) {
            const chip = el('button', 'chip', emoji + ' ' + name);
            chip.type = 'button';
            chip.dataset.path = path;
            chip.appendChild(el('small', 'chip-value'));
            chip.addEventListener('click', () => selectLockField(path));
            quick.appendChild(chip);
        }
        const search = menu.querySelector('#copero99-lock-search');
        search.addEventListener('input', () => renderLockResults(search.value));

        menu.querySelector('#copero99-export').addEventListener('click', () => {
            showSettings(false);
            openModal('Save settings', JSON.stringify(config), {
                note: 'Copy this text to back up your settings.'
            });
        });

        menu.querySelector('#copero99-import').addEventListener('click', () => {
            showSettings(false);
            openModal('Load settings', '', {
                note: 'Paste saved settings text, then press Load.',
                placeholder: '{"preset": ... }',
                applyLabel: 'Load',
                onApply: (text) => {
                    try {
                        const parsed = JSON.parse(text);
                        if (!parsed || typeof parsed !== 'object') throw new Error('not an object');
                        config = sanitizeConfig(keepLocked(parsed));
                        saveConfig();
                        updateMenuUI();
                        closeModal();
                        toast('Settings loaded');
                    } catch (err) {
                        toast("That text isn't valid settings");
                    }
                }
            });
        });

        menu.querySelector('#copero99-reset').addEventListener('click', () => {
            showSettings(false);
            confirmModal('Reset all settings?', 'Everything goes back to the defaults, and your switched values are removed. The mode and talent of the career in progress stay.', 'Reset', () => {
                config = sanitizeConfig(keepLocked(DEFAULT_CONFIG));
                saveConfig();
                updateMenuUI();
                toast('Settings reset');
            }, true);
        });
    }

