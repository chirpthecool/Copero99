    // ========================================================================
    // The panel's state, tabs, sliders and pop-up messages
    // ========================================================================

    // MENU (a side panel styled like Copero's own windows)

    let menuElement = null;
    let fabElement = null;
    let modalElement = null;
    let lastAge = null;
    let lastLockSig = '';
    let lastLocked = null;
    let lastSealed = null; // Whether the boost card was last drawn sealed (it opens when the career ends)
    let lastMode;
    const TABS = ['ovr', 'hof'];
    // Shown under the mode buttons
    const MODE_HINTS = {
        boost: "Copero still rolls your OVR; your talent shapes it season by season. Copero's events count in full, and the Ballon d'Or is a real vote.",
        max: 'Your OVR stays at 99.',
        age: "Your OVR follows the curve below, plus whatever Copero's events add or take."
    };
    // Slider rows: [config key, label, short description, how the value is shown, step]
    const SLIDERS = [
        ['peakOverall', 'Best OVR', 'The highest OVR you reach.', v => String(v)],
        ['peakAge', 'Peak age', 'The age you reach it.', v => String(v)],
        ['growthPerYear', 'Growth per year', 'OVR gained each year before the peak.', v => '+' + v],
        ['declineStartAge', 'Decline starts at', 'The age your OVR starts dropping.', v => String(v)],
        ['declinePerYear', 'Decline per year', 'OVR lost each year after that.', v => '−' + v],
        ['minOverall', 'Lowest OVR', 'Your OVR never falls below this.', v => String(v)],
        ['variance', 'Random swing', 'A random ± change each season.', v => (v === 0 ? 'Off' : '±' + v)]
    ];
    const BOOST_SLIDERS = [
        ['boostGrowth', 'Growth boost', "Multiplies Copero's OVR gains.", v => (v === 100 ? 'Off' : '×' + v / 100), 5],
        ['boostCap', 'Potential', 'Gains are boosted up to this OVR.', v => (v === 99 ? 'No limit' : String(v))],
        ['boostPeak', 'Peak age', 'The age you reach your potential by.', v => String(v)],
        ['boostAbove', 'Growth past potential', 'How much of a gain still counts beyond it.', v => v + '%', 5],
        ['boostDecline', 'Drops felt', 'How much of each OVR drop you feel.', v => v + '%', 5],
        ['boostStart', 'Head start', 'OVR added at 16 (Copero starts everyone at 50).', v => (v === 0 ? 'Off' : '+' + v)],
        ['boostGoals', 'Goals', 'More or fewer goals than Copero gives.', v => (v === 0 ? 'Off' : signed(v) + '%')],
        ['boostAssists', 'Assists', 'More or fewer assists than Copero gives.', v => (v === 0 ? 'Off' : signed(v) + '%')],
        ['boostApps', 'Games', 'More or fewer games a season (goals and assists follow).', v => (v === 0 ? 'Off' : signed(v) + '%')]
    ];
    const OFFER_SLIDERS = [
        ['offerQuality', 'Offer quality', 'How big the clubs that want you are.', v => ['Much smaller clubs', 'Smaller clubs', 'Normal', 'Good agent', 'Dream agent'][v + 2]]
    ];
    // Sandbox modifiers: Boost's playing traits, set by hand
    const SANDBOX_SLIDERS = [
        ['sandboxGoals', 'Goals', 'More or fewer goals than Copero gives (a keeper: clean sheets).', v => (v === 0 ? 'Off' : signed(v) + '%')],
        ['sandboxAssists', 'Assists', 'More or fewer assists than Copero gives (a keeper: fewer or more goals conceded).', v => (v === 0 ? 'Off' : signed(v) + '%')],
        ['sandboxApps', 'Games', 'More or fewer games a season (goals and assists follow).', v => (v === 0 ? 'Off' : signed(v) + '%')]
    ];
    const ALL_SLIDERS = SLIDERS.concat(BOOST_SLIDERS, OFFER_SLIDERS, SANDBOX_SLIDERS);
    // Pop-ups, bottom-left (the room beside Copero's centred card on wide screens, so they never cover the game). Two
    // kinds: a short note when you do something (`toast`), and your career's news (`news`): what a season brought, on one
    // card per season once it lands. A card's bar runs down while it shows (pointing at it stops the bar), then it goes
    let holdToasts = false;   // Set while the coming season is patched during its animation
    const heldNews = [];
    let newsTimer = null;
    function toastBox() {
        let box = document.getElementById('copero99-toasts');
        if (!box && document.body) {
            box = el('div');
            box.id = 'copero99-toasts';
            box.setAttribute('role', 'status');
            box.setAttribute('aria-live', 'polite');
            document.body.appendChild(box);
        }
        return box;
    }
    // A card that leaves when its bar has run down, or when its close button is pressed
    function popCard(card, life) {
        const box = toastBox();
        if (!box) return;
        card.style.setProperty('--life', life + 'ms');
        const bar = card.appendChild(el('i', 'toast-bar'));
        const leave = () => {
            if (card.classList.contains('leaving')) return;
            card.classList.add('leaving');
            setTimeout(() => card.remove(), 260);
        };
        bar.addEventListener('animationend', leave);
        const close = el('button', 'toast-close');
        close.type = 'button';
        close.setAttribute('aria-label', 'Dismiss');
        close.innerHTML = icon('close');
        close.addEventListener('click', leave);
        card.appendChild(close);
        box.appendChild(card);
        while (box.children.length > 3) box.firstChild.remove();
    }
    // A short note: something you just did worked (or didn't)
    function toast(message) {
        const box = toastBox();
        if (!box) return;
        const same = [...box.children].find(item => item.c99Text === message);
        if (same) same.remove();
        const card = el('div', 'toast note');
        card.c99Text = message;
        card.appendChild(el('span', 'toast-text', message));
        popCard(card, clamp(2500 + String(message).length * 40, 3500, 6000));
    }
    // Career news (a line with its icon): kept until the season it belongs to has landed, then shown with the rest of it
    function news(text, iconName) {
        if (!config.notifications || heldNews.some(item => item.text === text)) return;
        heldNews.push({ text: text, icon: iconName || 'sparkles' });
        // (a decision's news waits for the season it starts: the pass that sees it landed shows them)
        clearTimeout(newsTimer);
        if (!holdToasts) newsTimer = setTimeout(flushToasts, 700);
    }
    // The season has landed: its news on one card, under the club and age it happened at
    // `shown`: the career that just landed (the pass that shows it hasn't made it the current one yet)
    function flushToasts(shown) {
        clearTimeout(newsTimer);
        if (!heldNews.length || holdToasts || animating) return;
        const items = heldNews.splice(0);
        const state = shown || currentState;
        const season = state && Array.isArray(state.seasons) ? state.seasons[state.seasons.length - 1] : null;
        const club = season ? season.teamId : state && state.currentTeamId;
        const card = el('div', 'toast news');
        const head = card.appendChild(el('div', 'toast-head'));
        const crest = club && picture(clubLogo(club), '');
        if (crest) head.appendChild(crest);
        head.appendChild(el('b', '', club ? clubName(club, true) : 'Your career'));
        if (season || (state && state.player)) head.appendChild(el('small', '', 'Age ' + (season ? season.age : state.player.age)));
        const list = card.appendChild(el('ul', 'toast-list'));
        for (const item of items.slice(0, 4)) {
            const name = ICONS[item.icon] ? item.icon : 'sparkles';
            const line = list.appendChild(el('li', 'n-' + name));
            line.innerHTML = '<span class="toast-icon">' + icon(name) + '</span>';
            line.appendChild(el('span', '', item.text));
        }
        popCard(card, clamp(5000 + items.slice(0, 4).reduce((n, item) => n + item.text.length, 0) * 45, 7000, 14000));
    }

