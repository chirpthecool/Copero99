    // ========================================================================
    // Club offers and the transfer market
    // ========================================================================

    // Three of the biggest clubs for this career and boost roll (the same on every pass, new ones after a reroll)
    function bigClubs(key) {
        const list = Object.keys(gameData.teams).filter(id => gameData.teams[id].big);
        return list.length < 3 ? null : seededPicks(list, key, 3);
    }
    /**
     * The game picks the academy club by the option's teamId, and draws the
     * card from it too, so changing it is all it takes. The game's own club is
     * kept on the option, so losing the perk on a reroll gives it back.
     */
    function applyAcademyPerk(state, event, mode) {
        // Sandbox's club offers own the academy offer instead
        if (isSandbox(mode)) return;
        const want = mode === 'boost' && hasPerk('bigClub');
        const clubs = want ? bigClubs(String(state.seed) + ':' + boostSig()) : null;
        if (want && !clubs) return; // club list not read yet
        event.options.forEach((option, i) => {
            if (!option || option.type !== 'join_club') return;
            if (option.c99From === undefined) {
                if (!want) return;
                option.c99From = option.teamId;
            }
            const teamId = want ? clubs[i % clubs.length] : option.c99From;
            if (option.teamId !== teamId) {
                option.teamId = teamId;
                changed = true;
            }
        });
    }
    // The OVR a club of each world name (international reputation) wants before it signs you (the game's own table, Po)
    const CLUB_BARS = { [-1]: 0, 0: 55, 1: 65, 2: 73, 3: 78, 4: 83, 5: 87 };
    // The reputation level of clubs the game offers you at an OVR
    const offerLevel = (ovr) => [5, 4, 3, 2, 1, 0].find(level => ovr >= CLUB_BARS[level]) ?? -1;
    // Clubs only some players can join (the game's own rule)
    const CLUB_RULES = { 'guadalajara-chivas': 'MEX', 'athletic-club': 'ESP' };
    /**
     * A club of a reputation level for an offer: from the current club's
     * country if it has one, else its confederation, else anywhere (nearest
     * level if none). `key` makes the pick repeatable.
     */
    function offerClub(state, level, taken, key) {
        const own = gameData.teams[state.currentTeamId] || {};
        const nationality = state.player.nationality || {};
        const code = nationality.fifa_code;
        // No club yet (the academy offer): the player's own country and confederation
        const country = own.country || code;
        const confed = own.confed || nationality.confederation;
        const ids = Object.keys(gameData.teams).filter(id => !taken.has(id) && (!CLUB_RULES[id] || CLUB_RULES[id] === code));
        const pick = (list) => seededPicks(list, key, 1)[0] || null;
        for (let gap = 0; gap <= 6; gap++) {
            const near = ids.filter(id => Math.abs(repOf(id)[2] - level) === gap);
            const found = pick(near.filter(id => gameData.teams[id].country === country)) ||
                pick(near.filter(id => gameData.teams[id].confed === confed)) || pick(near);
            if (found) return found;
        }
        return null;
    }
    /**
     * How a club's season shapes its interest (offers follow the season in
     * the Living world, not the same few clubs career after career): a club
     * that just finished in your league's top 4 or won a cup or a continental
     * title ×2, one whose name rose this career ×1.5 (fell ×0.7), one in an
     * era on a high ×1.3 (in a slump ×0.6).
     */
    function seasonPull(state, id) {
        if (!worldOf(state)) return 1;
        const index = state.seasons.length;
        const last = world.results[index - 1];
        const league = last && last.comps.find(comp => comp.key === 'league');
        const shone = (league && Array.isArray(league.table) && league.table.slice(0, 4).indexOf(id) >= 0) || (!!last && last.comps.some(comp => comp.champ === id));
        const delta = world.deltas[id];
        const moved = Array.isArray(delta) ? delta.reduce((sum, n) => sum + (Number(n) || 0), 0) : 0;
        const era = clubEra(id, index);
        return (shone ? 2 : 1) * (moved > 0 ? 1.5 : moved < 0 ? 0.7 : 1) * (era > 0 ? 1.3 : era < 0 ? 0.6 : 1);
    }
    // A league's pull (strong leagues sign from everywhere, small ones mostly at home and nearby): a top
    // flight's weight as for the Golden Boot (2 the big five, 1.5 the next ones and Argentina's and Brazil's, 1 the rest),
    // 0.5 below the top flight
    const LEAGUE_PULL = { ...BOOT_WEIGHTS, ARG: 1.5, BRA: 1.5 };
    const leaguePull = (id) => {
        const team = gameData.teams[id];
        return !team ? 0.5 : team.tier === 1 ? LEAGUE_PULL[team.country] || 1 : 0.5;
    };
    // How much a club's need for a player in your position this window moves its bar: [OVR, chance]
    const CLUB_NEEDS = [[-4, 0.12], [-2, 0.2], [0, 0.36], [2, 0.2], [4, 0.12]];
    // How the market rates a player for a whole career (some careers your name travels further): [OVR, chance]
    const MARKET_NAME = [[-2, 0.1], [-1, 0.2], [0, 0.4], [1, 0.2], [2, 0.1]];
    // A club that let you go asks this much more OVR to want you back, except in windows it forgives you (`forgive`)
    const RELEASED = { bar: 8, forgive: 0.25 };
    // A club rarely signs its fierce rival's player (RIVALS): not at all, except in the windows it dares (Figo, `dare`)
    const MARKET_RIVAL = { bar: 99, dare: 0.05 };
    // The world's biggest clubs (world name 5) are only in the market for you now and then (`chance` a window each),
    // otherwise they ask `cold` more: a move there is a dream, not a given
    const ELITE = { chance: 0.4, cold: 6 };
    // A superteam (the 6th level on any scale) has its pick of the world: in the market for you `chance` of the windows,
    // else it asks `bar` more
    const SUPERTEAM_MARKET = { chance: 0.25, bar: 8 };
    // A regular (30+ games a season, the last two seasons at the club) is happy where he is: clubs no bigger than his ask
    // `bar` more (fewer sideways moves)
    const SETTLED = { bar: 3, games: 30 };
    // Suitors, rare and earned: a club that came in for you before comes back when it needs your position now
    // (its need at `need` or lower), `chance` a window, at most `returns` times; a club offered in the last `recent`
    // windows weighs `repeat` (the same clubs window after window)
    const SUITORS = { chance: 0.15, need: -2, returns: 2, recent: 2, repeat: 0.2 };
    // New clubs every window: a club already offered this
    // career weighs `seen` for each window it was offered in, `recent` more in the last windows; Copero's own pick only
    // stays when it never came in before, `keep` of the time
    const MARKET_FRESH = { seen: 0.3, recent: 0.3, keep: 0.5 };
    // A club's need for a player in your position this window (a lower bar when it needs one), the same every pass
    const marketRoll = (table, text) => {
        let pick = seeded(text)();
        return (table.find(([, chance]) => (pick -= chance) < 0) || [0])[0];
    };
    const clubNeed = (key, id) => marketRoll(CLUB_NEEDS, key + ':need:' + id);
    // The windows (decision steps) each club was offered in this career, before this one: { recent(id), before(id) }
    function offerMemory(state) {
        const step = Number(state.step) || 0;
        const offered = stats.offered || {};
        const earlier = (id) => (Array.isArray(offered[id]) ? offered[id].filter(n => n < step) : []);
        const windows = [...new Set([].concat(...Object.keys(offered).map(earlier)))].sort((a, b) => b - a).slice(0, SUITORS.recent);
        return { recent: (id) => earlier(id).some(n => windows.indexOf(n) >= 0), before: (id) => earlier(id).length };
    }
    // Remembers the clubs on this window's cards (the last few windows each)
    function noteOffers(state, options) {
        const step = Number(state.step) || 0;
        if (!stats.offered || typeof stats.offered !== 'object') stats.offered = {};
        let dirty = false;
        for (const option of options) {
            if (!option || option.type !== 'join_club' || !gameData.teams[option.teamId]) continue;
            const list = stats.offered[option.teamId] || (stats.offered[option.teamId] = []);
            if (list.indexOf(step) >= 0) continue;
            list.push(step);
            if (list.length > 8) list.shift();
            dirty = true;
        }
        if (dirty) saveStats();
    }
    /**
     * The transfer market of one window (Boost and Sandbox): whether a club
     * wants you. Its bar is the club's real strength less how far up clubs
     * sign a player of your age (OFFER_REACH), moved
     * by whether it needs a player in your position this window and by its
     * situation in the Living world (an era in a slump or on a high, a fall or
     * a rise in its league and continental standing: a club in a slump asks
     * less). What you bring: your OVR, how far your name travels this career,
     * an older player's age, your form and a contract's last year. A club
     * that let you go wants you back only rarely (RELEASED), your club's
     * fierce rival hardly ever (MARKET_RIVAL), the world's biggest clubs only
     * in some windows (ELITE), and while you're a regular clubs no bigger than
     * yours ask more (SETTLED), and only clubs that can pay the fee come in
     * (transferBudget); not those three for a story scene (`scene`:
     * a club that wants you is what it's about). The same window always
     * decides the same way.
     */
    // How much less clubs want a player past his body: base + per × wear OVR off his pull
    const TWILIGHT_MARKET = { base: 2, per: 3 };
    function marketBars(state, key, scene) {
        const roll = marketRoll;
        const age = Number(state.player.age) || 0;
        const last = state.seasons.length - 1;
        const form = last >= 0 ? Math.trunc(seasonPerf(state.seasons, last) / 2) : 0;
        // Past your body (twilight stage 2+), clubs look at the birth certificate: they want you much less
        const tw = age >= 30 && realRetireOn(currentMode()) ? twilight(state, age, Number(state.player.overall) || 0) : null;
        const old = tw && tw.level >= 2 ? Math.round(TWILIGHT_MARKET.base + TWILIGHT_MARKET.per * tw.wear) : age >= 32 ? 1 : 0;
        // In the last year of a contract you come cheap, so more clubs look (study S1: 39% of moves)
        const years = contractLeft(state);
        const pull = (Number(state.player.overall) || 0) + roll(MARKET_NAME, String(state.seed) + ':market') - old + form +
            (years === 1 ? MARKET_LAST_YEAR : 0);
        const eras = !!worldOf(state);
        const released = releasedBy(state);
        const here = state.currentTeamId;
        const size = clamp(repOf(here)[2], -1, 5);
        const recent = state.seasons.slice(-2);
        const settled = !scene && recent.length === 2 && !state.activeLoan && recent.every(season => season.teamId === here && coperoGames(season) >= SETTLED.games);
        // Gone on a last adventure (a league that pays for a name): the strong leagues stop looking,
        // except now and then
        const team = gameData.teams[here];
        const away = age >= ADVENTURE.from - 1 && !!team && team.tier === 1 && !!ADVENTURE.leagues[team.country];
        const seen = {};
        const bar = (id) => {
            const team = gameData.teams[id];
            const now = repOf(id);
            const world = clamp(now[2], -1, 5);
            const need = clubNeed(key, id);
            const era = eras ? clubEra(id, state.seasons.length) : 0;
            const moved = now[0] + now[1] - team.rep[0] - team.rep[1];
            const grudge = released.has(id) && seeded(key + ':forgive:' + id)() >= RELEASED.forgive ? RELEASED.bar : 0;
            const derby = !scene && RIVAL_PAIRS.has([here, id].sort().join('|')) && seeded(key + ':dare:' + id)() >= MARKET_RIVAL.dare ? MARKET_RIVAL.bar : 0;
            const cold = !scene && world === 5 && seeded(key + ':elite:' + id)() >= ELITE.chance ? ELITE.cold : 0;
            const picky = !scene && eras && eliteOf(id).some(Boolean) && seeded(key + ':superteam:' + id)() >= SUPERTEAM_MARKET.chance ? SUPERTEAM_MARKET.bar : 0;
            const faded = !scene && away && leaguePull(id) >= 1.5 && seeded(key + ':faded:' + id)() >= ADVENTURE.back ? ADVENTURE.fade : 0;
            return realStrength(id) - bandOf(OFFER_REACH, age) + need + clamp(Math.sign(era) * Math.round(Math.abs(era)) + moved, -2, 2) + grudge + derby + cold + picky + faded +
                (settled && world <= size ? SETTLED.bar : 0);
        };
        // ...and only a club that can pay the fee (transferBudget)
        return (id) => (id in seen ? seen[id] : (seen[id] = !!gameData.teams[id] && pull >= bar(id) && canAfford(state, id, years)));
    }
    /**
     * Where offers come from (study S1, real moves): the club's strength is
     * drawn from where real players of your OVR play (OFFER_CLUBS, its 10th to
     * 90th percentile), moved by your age (young players step up, older ones
     * down: OFFER_AGE) and by `shift` (Super agent, Offer quality). Its
     * country from the real shares for the OVR (OFFER_WHERE: your club's
     * country, your own, the rest of the confederation, further away).
     */
    const OFFER_CLUBS = [[52, [60.9, 63.5, 65.9, 68.4, 70.9]], [57, [62, 64.5, 67.2, 70.3, 73.4]], [62, [63.5, 65.1, 67.4, 70.5, 73.8]],
        [67, [65.8, 67.4, 69.5, 71.5, 73.9]], [72, [69.2, 70.7, 72.5, 75, 77.1]], [77, [72.8, 74.9, 76.9, 79.2, 81.1]], [82, [76.9, 79, 80.8, 83.6, 85.6]],
        [87, [82.2, 84, 85.6, 86.8, 87.7]]];
    const OFFER_AGE = [[20, 1.3], [23, 0.8], [27, 0.5], [30, -0.3], [33, -1.1], [Infinity, -1.2]];
    // How far above your OVR a club of your age signs you at most (the 90th percentile of new club minus OVR)
    const OFFER_REACH = [[20, 19.6], [23, 12.6], [27, 7.9], [30, 5.9], [Infinity, 4.9]];
    // [your club's country, your own country, the rest of the confederation, another confederation] by OVR
    const OFFER_WHERE = [[55, [84.3, 2.6, 10.1, 3]], [60, [80.7, 4, 13, 2.4]], [65, [76, 4.7, 16.2, 3.1]], [70, [68.4, 7.2, 18.2, 6.1]],
        [75, [56.8, 9.8, 23.8, 9.6]], [80, [46.9, 8.8, 34.1, 10.1]], [85, [33.1, 10.9, 46.5, 9.5]], [Infinity, [19.1, 11.7, 58.5, 10.6]]];
    // How close to the drawn strength a club must be (OVR points), and the last contract year's lift to your pull
    // (OFFER_STEP: one notch of Offer quality or Super agent)
    const OFFER_SPREAD = 2.5, MARKET_LAST_YEAR = 2, OFFER_STEP = 4;
    function offerTarget(state, rng, shift) {
        const ovr = Number(state.player.overall) || 0;
        const q = OFFER_CLUBS[0][1].map((_, k) => curve(OFFER_CLUBS.map(([o, row]) => [o, row[k]]), ovr));
        // The percentile drawn, between the 10th and the 90th (a little past them at the ends)
        const at = clamp(rng() * 5 - 0.25, -0.25, 4.25);
        const k = clamp(Math.floor(at), 0, 3);
        return q[k] + (q[k + 1] - q[k]) * (at - k) + bandOf(OFFER_AGE, Number(state.player.age) || 25) + shift;
    }
    /**
     * One offer's club among `ids`: near the drawn strength, from a country
     * by the real shares (a country with no club near it gets less than its
     * share), weighted by `weight` (the club's season, fewer repeats).
     */
    function pickOffer(state, ids, slotKey, shift, weight) {
        if (!ids.length) return null;
        const rng = seeded(slotKey + ':offer');
        const target = offerTarget(state, rng, shift);
        const own = gameData.teams[state.currentTeamId] || {};
        const nat = state.player.nationality || {};
        const shares = bandOf(OFFER_WHERE, Number(state.player.overall) || 0);
        const kind = (team) => (team.country === (own.country || nat.fifa_code) ? 0 : team.country === nat.fifa_code ? 1 :
            team.confed === (own.confed || nat.confederation) ? 2 : 3);
        // (each club's closeness and kind once: the pick below looks at every club twice)
        const nears = new Map(), kinds = new Map();
        for (const id of ids) {
            nears.set(id, Math.exp(-0.5 * Math.pow((realStrength(id) - target) / OFFER_SPREAD, 2)));
            kinds.set(id, kind(gameData.teams[id]));
        }
        const near = (id) => nears.get(id);
        const sums = [0, 0, 0, 0];
        for (const id of ids) sums[kinds.get(id)] += near(id);
        const w = (id) => {
            const k = kinds.get(id);
            return shares[k] * near(id) / Math.max(1, sums[k]) * weight(id);
        };
        return ids.some(id => w(id) > 0) ? weightedPick(ids, w, rng) : weightedPick(ids, near, rng);
    }
    // Decision screens with club offers (the academy offer has three clubs and no Stay), and Copero's stories whose club card
    // is a club that came in for you (the fan backlash's "Leave the club for" was Copero's own pick, so a
    // player at a last adventure got Real Madrid)
    const OFFER_EVENTS = ['transfer', 'contract_non_renewal', 'academy_offer'];
    const STORY_OFFERS = ['fan_backlash', 'club_crisis'];
    const storyOffer = (event) => event.type === 'career_event' && STORY_OFFERS.indexOf(event.eventKey) >= 0 && !event.c99Scene && !event.variantKey;
    // How many times the Offer quality slider was moved this visit (part of the offers' key)
    let offerRoll = 0;
    /**
     * Boost and Sandbox: transfer windows and contract ends go through the
     * transfer market (marketBars, pickOffer): Copero's own club stays when
     * it wants you and sits where the market aims, otherwise another club
     * that does. A young player behind the first team may get a loan card
     * (loanDue). Sandbox: "Offer quality" moves each offer a few notches
     * stronger or weaker (in the academy, reputation levels),
     * and "4 club offers" adds a club (on a transfer the game shows Stay as
     * the fourth card). Boost perks do the same (Super agent: one notch better;
     * Extra club offer), but not in the academy, which Big-club interest owns.
     * Clubs offered in the last windows come up less, and now and then one
     * that came in before returns (SUITORS). The game signs whatever club an option names
     * and draws its card from it, as with Big-club interest. The game's own
     * clubs are kept on the options, so Vanilla gives them back. Runs every
     * pass, so changes show at once.
     */
    // What each window's offers were last worked out from (the market looks at every club: once per change, not every pass)
    const offersMemo = new WeakMap();
    function applyOffers(state, event, mode) {
        // A decision the Retire card took over (applyRetirement) keeps the club it already has: run again, this put the
        // extra club back in front of Sandbox's lone Retire card (so it was never pressed) and moved the kept club's slot
        if ((OFFER_EVENTS.indexOf(event.type) === -1 && !(mode && storyOffer(event))) || gameData.status !== 'ready' || event.c99Options) return;
        const base = [state.seed, mode, offerRoll, config.offerQuality, config.extraOffer, config.boostPerks, state.player.overall, state.player.age,
            state.currentTeamId, state.seasons.length, worldOf(state) ? world.seasons : ''].join('|');
        const optionsSig = () => event.options.map(o => o && (o.id + '>' + o.teamId + '>' + o.type)).join();
        const count = stats.offered && Object.keys(stats.offered).length;
        const memo = offersMemo.get(event);
        if (memo && memo.base === base && memo.options === optionsSig()) {
            if (memo.count === count) return;
            // The offers only read the windows before this one (offerMemory): this window's own clubs, just noted, change
            // nothing, so working them out again would give the same clubs
            const earlier = offeredBefore(state);
            if (memo.earlier === earlier) {
                memo.count = count;
                return;
            }
        }
        applyOffersNow(state, event, mode);
        offersMemo.set(event, { base, count, earlier: offeredBefore(state), options: optionsSig() });
    }
    // The clubs offered in the windows before this one (what offerMemory reads), as text
    function offeredBefore(state) {
        const step = Number(state.step) || 0;
        const offered = stats.offered || {};
        return Object.keys(offered).map(id => (Array.isArray(offered[id]) ? id + ':' + offered[id].filter(n => n < step).join('.') : id)).join();
    }
    function applyOffersNow(state, event, mode) {
        const academy = event.type === 'academy_offer';
        if (academy && mode === 'boost') return;
        const story = storyOffer(event);
        const sandbox = isSandbox(mode);
        const boost = mode === 'boost';
        // Super agent always; Ambitious / Content in some windows
        const ambition = character('ambition');
        const quality = sandbox ? config.offerQuality : boost && hasPerk('superAgent') ? 1
            : ambition && careerRng(state, 'ambition', event.id)() < Math.abs(ambition) / 100 ? Math.sign(ambition) : 0;
        const extra = !story && (sandbox ? config.extraOffer : boost && hasPerk('extraOffer'));
        const options = event.options;
        // Every move of the Offer quality slider brings new clubs (offerRoll), even back at the same quality
        const key = String(state.seed) + ':' + event.id + (sandbox && offerRoll ? ':' + offerRoll : '');
        const taken = new Set([state.currentTeamId, state.contractTeamId]);
        // Transfers and contract ends go through the market; the academy only moves with Offer quality
        const wants = mode && !academy ? marketBars(state, key) : null;
        const want = !!wants || quality !== 0;
        const code = (state.player.nationality || {}).fifa_code;
        const memory = offerMemory(state);
        // This window, one club that came in before may come back (the first slot it fits)
        let suitorDue = !!wants && seeded(key + ':suitor')() < SUITORS.chance;
        // A club offered before weighs less (MARKET_FRESH)
        const fresh = (id) => Math.pow(MARKET_FRESH.seen, memory.before(id)) * (memory.recent(id) ? MARKET_FRESH.recent : 1);
        const released = releasedBy(state);
        // Super agent (Boost) and Sandbox's Offer quality: the agent gets clubs `quality` × OFFER_STEP stronger (or weaker)
        // interested, so they needn't want you on their own; never your club's fierce rival or a club that let you go
        const own = state.currentTeamId;
        const open = (id) => !taken.has(id) && (!CLUB_RULES[id] || CLUB_RULES[id] === code);
        // (each club's weight is the same all through one window's offers, so it's worked out once)
        const weights = new Map();
        const weight = (id) => {
            let w = weights.get(id);
            if (w === undefined) weights.set(id, w = seasonPull(state, id) * fresh(id));
            return w;
        };
        const slotClub = (original, slotKey) => {
            if (!mode || academy) return offerClub(state, clamp(repOf(original)[2] + quality, -1, 5), taken, slotKey);
            const shift = quality * OFFER_STEP;
            if (quality) {
                taken.add(original);
                return pickOffer(state, Object.keys(gameData.teams).filter(id => open(id) && !released.has(id) && !RIVAL_PAIRS.has([own, id].sort().join('|'))), slotKey, shift, weight);
            }
            const keen = Object.keys(gameData.teams).filter(id => open(id) && wants(id));
            // A suitor that earned its return, now and then
            if (suitorDue) {
                const back = keen.filter(id => memory.before(id) >= 1 && memory.before(id) <= SUITORS.returns && clubNeed(key, id) <= SUITORS.need);
                if (back.length) {
                    suitorDue = false;
                    return weightedPick(back, id => seasonPull(state, id), seeded(slotKey + ':suitors'));
                }
            }
            // Copero's own club, when it wants you, never came in before and sits near where the market aims, some of the time
            if (keen.indexOf(original) >= 0 && !memory.before(original) && Math.abs(realStrength(original) - offerTarget(state, seeded(slotKey + ':offer'), 0)) <= OFFER_SPREAD &&
                seeded(slotKey + ':again')() < MARKET_FRESH.keep) return original;
            // Nobody wants you: Copero's own club came back then
            return pickOffer(state, keen, slotKey, 0, weight);
        };
        const last = options.reduce((at, option, i) => (option && (option.type === 'join_club' || option.c99Loan) && !option.c99Added ? i : at), -1);
        // An ageing star now and then hears from a league that pays for a name (adventureClub), in place of the last club
        const voyage = mode && !academy && !story ? adventureClub(state, taken, key) : null;
        const loan = mode && event.type === 'transfer' && !voyage && loanDue(state, key);
        options.forEach((option, i) => {
            if (!option || (option.type !== 'join_club' && !option.c99Loan) || option.c99Added) return;
            if (option.c99From === undefined) {
                if (!want) {
                    taken.add(option.teamId);
                    return;
                }
                option.c99From = option.teamId;
            }
            const trip = i === last && voyage ? voyage : null;
            const lent = i === last && loan ? loanClub(state, taken, key) : null;
            const teamId = trip || lent || (want && slotClub(option.c99From, key + ':' + i)) || option.c99From;
            // Copero signs a join_loan option as a loan from any screen (its own loan offers are made of them)
            const type = lent ? 'join_loan' : 'join_club';
            if (option.c99Loan !== undefined || lent) {
                if (option.type !== type) {
                    option.type = type;
                    changed = true;
                }
                option.c99Loan = !!lent;
            }
            taken.add(teamId);
            if (option.teamId !== teamId) {
                option.teamId = teamId;
                changed = true;
            }
            if (!!option.c99Adventure !== !!trip) {
                if (trip) option.c99Adventure = true;
                else delete option.c99Adventure;
                changed = true;
            }
        });
        const added = options.findIndex(option => option && option.c99Added);
        if (extra) {
            const first = options.find(option => option && option.type === 'join_club' && !option.c99Added);
            // A club of its own, never one Copero offered and the market passed over
            options.forEach(option => option && option.c99From !== undefined && taken.add(option.c99From));
            const teamId = slotClub(first ? (first.c99From !== undefined ? first.c99From : first.teamId) : null, key + ':extra');
            if (!teamId) {
                if (wants) noteOffers(state, options);
                return;
            }
            if (added < 0) {
                // Clubs first, then Stay (and Retire), like the game's own order
                const at = options.reduce((last, option, i) => (option && option.type === 'join_club' ? i + 1 : last), 0);
                options.splice(at, 0, { id: 'c99-offer-' + teamId, type: 'join_club', teamId: teamId, c99Added: true });
                changed = true;
            } else if (options[added].teamId !== teamId) {
                // Offer quality changed: the added club follows
                options[added].teamId = teamId;
                changed = true;
            }
        } else if (added >= 0) {
            options.splice(added, 1);
            changed = true;
        }
        if (wants) noteOffers(state, options);
    }
    /**
     * Loans (study S1): a player who barely played last season (c99Role
     * none, barely or fringe) at the club he's still at, and who is clearly
     * below its eleven (LOAN_GAP), may hear that it
     * wants him out on loan, `chance` of the windows by age (real loans:
     * 9.4% of 16-19s a season, 1.5% of 30-32s), to a club about his level
     * where he'd play. Career and Sandbox transfer windows: the last club card.
     */
    const LOAN_CHANCE = [[20, 0.35], [23, 0.3], [27, 0.2], [30, 0.1], [Infinity, 0]];
    const BEHIND = ['none', 'barely', 'fringe'], LOAN_GAP = -3;
    function loanDue(state, key) {
        const last = state.seasons[state.seasons.length - 1];
        if (state.activeLoan || !last || last.teamId !== state.currentTeamId || BEHIND.indexOf(last.c99Role) < 0 ||
            (Number(state.player.overall) || 0) - realStrength(state.currentTeamId) > LOAN_GAP) return false;
        return seeded(key + ':loan')() < bandOf(LOAN_CHANCE, Number(state.player.age) || 0);
    }
    function loanClub(state, taken, key) {
        const ovr = Number(state.player.overall) || 0;
        const code = (state.player.nationality || {}).fifa_code;
        const ids = Object.keys(gameData.teams).filter(id => !taken.has(id) && (!CLUB_RULES[id] || CLUB_RULES[id] === code) && realStrength(id) <= ovr + 3 &&
            realStrength(id) < realStrength(state.currentTeamId));
        return pickOffer(state, ids, key + ':loan', 0, id => seasonPull(state, id));
    }
    /**
     * A last adventure (twenty-second round, from real careers: Ronaldo at
     * Al-Nassr, Messi at Inter Miami, Iniesta at Vissel Kobe, Pirlo in New
     * York): from 31, a player who was 84+ at his best hears now and then from
     * a league that pays for a name: `chance` a window at 31, `per` more a
     * year, at most `max`. The league by its weight (never your own), the club
     * by how big it is at home and in the world. Boost and Sandbox transfer
     * windows; the card gets a "Last adventure" tag. Null when not this window.
     */
    // (`fade`: what the strong leagues ask more of a player who went there, except `back` of the windows)
    const ADVENTURE = { from: 31, peak: 84, chance: 0.1, per: 0.07, max: 0.45, ease: 0.3, fade: 6, back: 0.15, leagues: { KSA: 3, USA: 3, TUR: 1.5, JPN: 1, CHN: 0.6, AUS: 0.5 } };
    function adventureClub(state, taken, key) {
        const age = Number(state.player.age) || 0;
        const best = state.seasons.reduce((top, s) => Math.max(top, Number(s.overall) || 0), Number(state.player.overall) || 0);
        if (age < ADVENTURE.from || best < ADVENTURE.peak) return null;
        const rng = seeded(key + ':adventure');
        if (rng() >= Math.min(ADVENTURE.max, ADVENTURE.chance + ADVENTURE.per * (age - ADVENTURE.from))) return null;
        const here = (gameData.teams[state.currentTeamId] || {}).country;
        const leagues = Object.keys(ADVENTURE.leagues).filter(code => code !== here);
        const country = weightedPick(leagues, code => ADVENTURE.leagues[code], rng);
        const clubs = Object.keys(gameData.teams).filter(id => !taken.has(id) && gameData.teams[id].country === country && gameData.teams[id].tier === 1);
        return clubs.length ? weightedPick(clubs, id => Math.pow(2, Math.max(0, repOf(id)[0]) + Math.max(0, repOf(id)[2])), rng) : null;
    }
    // The fiercest rivalries among Copero's clubs (Copero has no list of its own; its "rival" offers are just bigger clubs)
    const RIVALS = [
        ['barcelona', 'real-madrid'], ['real-madrid', 'atletico-madrid'], ['barcelona', 'espanyol'], ['sevilla', 'real-betis'], ['athletic-club', 'real-sociedad'],
        ['celta-vigo', 'deportivo-la-coruna'], ['valencia', 'villarreal'],
        ['arsenal', 'tottenham'], ['liverpool', 'everton'], ['liverpool', 'manchester-united'], ['manchester-city', 'manchester-united'], ['chelsea', 'tottenham'],
        ['newcastle', 'sunderland'], ['aston-villa', 'birmingham'], ['leeds', 'manchester-united'], ['nottingham-forest', 'derby'], ['west-ham', 'millwall'],
        ['southampton', 'portsmouth'], ['crystal-palace', 'brighton'],
        ['inter', 'ac-milan'], ['inter', 'juventus'], ['juventus', 'torino'], ['as-roma', 'lazio'], ['genoa', 'sampdoria'], ['napoli', 'juventus'], ['fiorentina', 'juventus'],
        ['paris-saint-germain', 'olympique-de-marseille'], ['olympique-lyonnais', 'saint-etienne'], ['nice', 'monaco'],
        ['benfica', 'sporting-lisboa'], ['benfica', 'porto'], ['porto', 'sporting-lisboa'],
        ['ajax', 'feyenoord'], ['ajax', 'psv'], ['psv', 'feyenoord'],
        ['celtic', 'rangers'], ['hearts', 'hibernian'], ['dundee', 'dundee-united'],
        ['galatasaray', 'fenerbahce'], ['besiktas', 'fenerbahce'], ['galatasaray', 'besiktas'],
        ['anderlecht', 'club-brugge'], ['club-brugge', 'cercle-brugge'], ['anderlecht', 'standard-liege'],
        ['olympiacos', 'panathinaikos'], ['aek-atenas', 'olympiacos'], ['paok', 'aris-thessaloniki'],
        ['crvena-zvezda', 'fk-partizan'], ['dinamo-zagreb', 'hajduk-split'], ['spartak-moscow', 'cska-moscow'], ['zenit', 'spartak-moscow'],
        ['boca-juniors', 'river-plate'], ['racing-club', 'independiente'], ['rosario-central', 'newells-old-boys'], ['estudiantes', 'gimnasia-lp'], ['san-lorenzo', 'huracan'],
        ['flamengo', 'fluminense'], ['flamengo', 'vasco-da-gama'], ['botafogo', 'flamengo'], ['corinthians', 'palmeiras'], ['corinthians', 'sao-paulo'],
        ['palmeiras', 'sao-paulo'], ['gremio', 'internacional'], ['cruzeiro', 'atletico-mg'], ['club-nacional', 'penarol'],
        ['guadalajara-chivas', 'club-america'], ['club-america', 'unam-pumas'], ['club-america', 'cruz-azul'], ['monterrey', 'tigres-uanl'],
        ['los-angeles-galaxy', 'los-angeles-fc'], ['new-york-rb', 'new-york-city-fc'], ['portland-timbers', 'seattle-sounders'],
        ['al-ahly', 'zamalek'], ['al-hilal', 'al-nassr'], ['al-ittihad', 'al-ahli']
    ];
    const RIVAL_PAIRS = new Set(RIVALS.map(pair => pair.slice().sort().join('|')));

