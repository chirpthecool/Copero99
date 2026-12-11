    // ========================================================================
    // The career on screen and the pass that patches it
    // ========================================================================

    let currentState = null;  // The career on screen (during the season animation: the season before it)
    let liveState = null;     // The career being patched (during the season animation: the coming season)
    let animating = false;    // The game is animating towards the coming season
    let animPhase = null;     // That animation's phase (ANIM_PHASES)
    let celebration = null;   // During that animation: the trophies and awards the game is about to celebrate (its own list)
    // Copero's season animation, in order (about 0.3 s apart; the trophies come at 1.15 s, the end at 3.2 s)
    const ANIM_PHASES = ['metrics', 'identity', 'history', 'stats', 'trophies', 'overall', 'postOverall'];
    // The coming season's results are out once the game shows its trophies (a phase it doesn't have yet counts as out)
    const seasonLanded = () => !animating || ANIM_PHASES.indexOf(animPhase) < 0 || ANIM_PHASES.indexOf(animPhase) >= ANIM_PHASES.indexOf('trophies');
    let lastPhase = null;     // Value of the data-career-phase attribute
    let rawOvr = { seed: '', ages: {} }; // The game's own OVR at each age, read before the script touches it
    let lockStatus = {};      // path -> 'ok' | 'missing' | 'type' | 'error' (result of the last pass)
    let lastBoostNote = '';   // e.g. "+5 OVR · hot season", shown on the boost card
    let changed = false;      // Set when a pass edits the career, so the page gets redrawn
    let forceRedraw = false;  // Set when the menu edits the career between passes (e.g. a reroll changed the starting OVR)
    // Fields the script adds (all named c99…; Copero ignores them and copies them into the next career with the rest).
    // build.js refuses to build when the code uses a c99 name that isn't listed here.
    // C99 FIELDS
    //   On the career
    //     c99Aged       the step whose ages were already shifted back (shiftAges)
    //   On a season
    //     c99Apps       Copero's own appearances, before the role trait (recordSeasons)
    //     c99Form       the season's form (recordSeasons)
    //     c99Carry      Talisman's lift on its clubs, per club [home, continental] (recordSeasons)
    //     c99Coach      the coaches' lift on its clubs, as c99Carry (recordSeasons)
    //     c99Matches    real games played, all competitions (applyRealGames)
    //     c99League     of those, league games (applyRealGames)
    //     c99Real       real-life goals and assists a game were applied (applyRealism, applyRealSeasons)
    //     c99Pos        the position the season was played in (processSeasons; the player card shows it, markPosition)
    //     c99Role       the season's real role by share of minutes: none, barely, fringe, rotation, starter (applyRealSeasons)
    //     c99Wear       how worn the body was, past its age (twilightSeasons)
    //     c99Knock      OVR lost to a knock (twilightSeasons)
    //     c99Banned     the club trophies a ban took away (keepQualified)
    //     c99Up         a promotion: { how, pos } (promotion rules)
    //     c99Won        the script's own trophies and awards: Europe's third cup, the Golden Ball (addOwnTrophy)
    //   On a decision (currentEvent)
    //     c99Blocked    an injury Block injuries already counted (protectCareer)
    //     c99Plain      a plain Copero event that comes back this time (applyPlainEvent)
    //     c99Scene      the story scene it became, '' for none (applyScene)
    //     c99Level      the retirement stage it was looked at with (applyRetirement)
    //     c99Options    the cards Copero gave, kept while only Retire shows (applyRetirement)
    //     c99Type       its type, kept while it shows as a transfer window (applyRetirement)
    //     c99HurtRolled the old-body injury roll was made (oldInjury)
    //     c99Hurt       that roll's result (oldInjury)
    //     c99Was        type and cards before a contract kept you (keepContract, applyRelease)
    //     c99Told       its toast was shown (keepContract, applyRelease)
    //     c99Position   the manager's new position for you: { from, to }, null for none (applyPositionEvent); on its
    //                   cards, the position a card moves you to ('' to stay)
    //     c99Drift      whether the years moved your position at this decision, or a new club or manager moved it
    //                   back (applyPositionMove, positionBack)
    //   On a decision's card (option)
    //     c99Added      a card the script added (an extra offer, the Stay card, a national-team period: applyNationalTeam)
    //     c99From       the club Copero put on it (applyOffers)
    //     c99Adventure  a last-adventure club (applyOffers)
    //     c99Called     the decision's national call-up was rolled: true called, false not (on its first season; applyNationalTeam)
    //     c99Loan       a club card turned into a loan (true) or back (false) (applyOffers, loanDue)
    //     c99Retire     the script's own Retire card (applyRetirement)
    //   On page elements
    //     c99Anchor     the launchers' anchor (panel shell)
    //     c99Count      data-c99-count: cards counted in a list (cards and table)
    //     c99Fit        the club-fit chip's signature (cards and table); a trophy case's fitted size (fitTrophyCase)
    //     c99Watched    a card already watched (cards and table)
    //     c99Guard      a wrapper that blocks the achievement sync (achievements)
    //     c99Sig        a panel section's last drawn signature (panel refresh)
    //     c99Text       a note's message (toast)
    //     c99Period     data-c99-period: a played season-table row's age, which opens its seasons (markAge, openSeasonSheet)
    //     c99Tip        data-c99-tip: a hover tip's text (tips)
    // END C99 FIELDS
    function patchCareerState(state) {
        if (!state || !state.player) return;
        // A stretch played past 39 gets its real ages back first
        shiftAges(state);
        if (rawOvr.seed !== String(state.seed)) rawOvr = { seed: String(state.seed), ages: {} };
        if (!(state.player.age in rawOvr.ages)) rawOvr.ages[state.player.age] = state.player.overall;
        trackCareer(state);
        const event = state.currentEvent;
        const decision = !!event && Array.isArray(event.options);
        const mode = currentMode();
        // A new position (the manager's offer taken, or the years)
        applyPositionMove(state, mode);

        // 1) The decision on screen, before its clubs are worked on: Sandbox's Protection, then (past your body) a club
        //    decision that becomes a real injury, a club letting you go, the Stay card on loan offers, Copero's plain
        //    events, Sandbox's Lucky events, sure qualification and lifted bans
        protectCareer(state, event, mode);
        if (decision) {
            oldInjury(state, event, mode);
            applyRelease(state, event, mode);
            applyLoanStay(state, event, mode);
        }
        if (event && event.type === 'career_event') applyPositionEvent(state, event, mode);
        if (event && event.type === 'career_event') applyPlainEvent(state, event, mode);
        if (isSandbox(mode) && config.luckyEvents && event && event.type === 'career_event') makeLucky(state, event);
        qualifyForTournaments(state, mode);
        liftBan(state, mode);

        // 2) The new seasons: as Copero gave them (their form), the role trait on Copero's own games, playing on past
        //    your body, real-life goals and assists a game, the playing traits, then a ban's fallout. Once the club list is
        //    read, the real season (applyRealSeasons) replaces the real-life rates
        if (mode) {
            recordSeasons(state);
            applyRoleTrait(state);
            applyRealSeasons(state, mode);
            applyNationalTeam(state, mode);
            twilightSeasons(state, mode);
            applyRealism(state);
            applyStatTraits(state);
        }
        applyBanFallout(state, mode);

        // 3) OVR (nothing until a mode is picked), then the seasons not looked at yet: their OVR inside a decision,
        //    the trophy rules, the awards, the perks
        applyOvr(state, mode);
        processSeasons(state, mode);
        playerValue(state);

        // 4) Decision screens with clubs: Big-club interest's academy, the club offers, the Retire card, story scenes
        if (event && event.type === 'academy_offer' && decision) applyAcademyPerk(state, event, mode);
        if (decision) {
            applyOffers(state, event, mode);
            applyRetirement(state, event, mode);
            applyScene(state, event, mode);
        }

        // 5) Switch values (Sandbox only; last, so they win over everything above)
        if (isSandbox(mode)) applyLocks(state);
        else lockStatus = {};
    }
    // Sandbox's Protection on the decision on screen: the cheats are noted (Hall of Fame), and a blocked injury is counted
    // and announced once (the click itself is changed: decisionClick)
    function protectCareer(state, event, mode) {
        if (!isSandbox(mode)) return;
        if (state.seasons.length > 0) {
            if (config.preventInjuries) noteCheat('Block injuries');
            if (config.preventSuspensions) noteCheat('Block suspensions');
            if (config.forceQualify) noteCheat('Always qualify');
        }
        const options = event && Array.isArray(event.options) ? event.options : [];
        if (blocksInjury(event) && !event.c99Blocked && options.some(option => option && option.optionKey === 'continue')) {
            event.c99Blocked = true;
            stats.injuries++;
            noteCheat('Block injuries');
            saveStats();
        }
    }
    // World Cup qualification is random in Copero; Sandbox's Always qualify or Boost's Golden generation perk make it
    // a sure thing (a call-up still needs a high enough OVR)
    function qualifyForTournaments(state, mode) {
        const sure = (isSandbox(mode) && config.forceQualify) || (mode === 'boost' && hasPerk('goldenGen'));
        if (!sure || !Array.isArray(state.upcomingNationalTournaments)) return;
        for (const tournament of state.upcomingNationalTournaments) {
            if (tournament && tournament.selectionQualified === false) {
                tournament.selectionQualified = true;
                changed = true;
            }
        }
    }
    // Sandbox's Block suspensions: Copero keeps the ban's counter at the top level of the career (the player is checked too)
    function liftBan(state, mode) {
        if (!isSandbox(mode) || !config.preventSuspensions) return;
        let cleared = false;
        for (const holder of [state, state.player]) {
            if (holder.suspensionSeasonsRemaining) {
                holder.suspensionSeasonsRemaining = 0;
                cleared = true;
            }
        }
        if (!cleared) return;
        changed = true;
        stats.suspensions++;
        noteCheat('Block suspensions');
        saveStats();
        news('Your ban is lifted: you can play again.', 'check');
    }
    // The OVR: Sandbox's Always 99, its planned curve (plus Copero's own events, minus playing on past your body), or Boost
    function applyOvr(state, mode) {
        const player = state.player;
        let target = null;
        if (mode === 'max') target = 99;
        else if (mode === 'age') {
            target = clamp(calculateOVR(player.age || 16) + eventsTotal(state) - (realRetireOn(mode) ? twilightToll(state) : 0), CURVE_MIN_OVR, CURVE_MAX_OVR);
        } else if (mode === 'boost') applyBoost(state, player);
        // Only when different (an unneeded write would redraw the page)
        if (target !== null && player.overall !== target) {
            player.overall = target;
            changed = true;
        }
    }
    // Set when a new career starts with no season played: the panel opens by itself, with its intro animation
    let introPending = false;
    /**
     * The counters and the picked mode belong to one career: a new career
     * starts them over (so it waits for a new pick). Also settles the Boost
     * loan gamble.
     */
    function trackCareer(state) {
        const seed = String(state.seed);
        if (stats.seed !== seed) {
            // A career started by "Start over" is a new career like any other: it waits for a new pick (startOver)
            document.documentElement.classList.remove('c99-restarting');
            stats.seed = seed;
            stats.injuries = 0;
            stats.suspensions = 0;
            // Loans turned down before the script first saw this career don't count (and don't trigger the gamble)
            stats.loans = countStays(state);
            stats.picked = null;
            stats.cheats = [];
            stats.rolled = null;
            stats.rerolled = false;
            stats.peeked = false;
            stats.retireTold = 0;
            stats.farewell = 0;
            stats.farewellWay = '';
            stats.banSeen = '';
            stats.loanGrew = 0;
            stats.offered = {};
            stats.renewal = null;
            stats.positionMove = null;
            stats.positionsAsked = 0;
            stats.positionsDrifted = 0;
            stats.positionHome = '';
            stats.positionChanged = null;
            // Seasons played before the script first saw this career keep what the game gave them
            stats.seasonsSeen = state.seasons.length;
            saveStats();
            // A career that starts now (not one already under way when the script first saw it) opens the panel on the pick
            introPending = state.seasons.length === 0;
            return;
        }
        if (stats.seasonsSeen < 0) {
            stats.seasonsSeen = state.seasons.length;
            saveStats();
        }
        const stays = countStays(state);
        if (stays > stats.loans) {
            const first = stats.loans === 0;
            stats.loans = stays;
            saveStats();
            // Only the first stay of a career is a gamble
            if (first && currentMode() === 'boost') loanGamble();
        }
    }
    /**
     * Seasons the script hasn't looked at yet, each handled once (during the
     * season animation, before the game shows them): Sandbox's OVR for
     * the seasons inside a decision (the game records each season's OVR before
     * the script sets the new one), no endless league title runs, the big
     * continental cup kept as often as the real one is won, the Golden Boot race and the Ballon d'Or vote (all
     * Boost and Sandbox; Vanilla keeps Copero's own) and the market value (every mode).
     */
    function processSeasons(state, mode) {
        const seasons = state.seasons;
        if (stats.seasonsSeen >= seasons.length) return;
        const events = eventsTotal(state);
        for (let i = Math.max(0, stats.seasonsSeen); i < seasons.length; i++) {
            const season = seasons[i];
            if (!season || typeof season !== 'object') continue;
            // The position it was played in (the player card shows it for a season picked in the Living world)
            if (season.c99Pos === undefined && state.player && state.player.position) season.c99Pos = state.player.position;
            const inside = i > 0 && seasons[i - 1] && seasons[i - 1].periodIndex === season.periodIndex;
            // (Always 99: the stretch's first season too, which holds an event's cost taken at the click)
            if ((inside && mode === 'age') || mode === 'max') {
                const ovr = mode === 'max' ? 99 : clamp(calculateOVR(Number(season.age)) + events, CURVE_MIN_OVR, CURVE_MAX_OVR);
                if (season.overall !== ovr) {
                    season.overall = ovr;
                    changed = true;
                }
            }
            if (mode) banTrophies(state, i);
            if (mode) realPromotion(state, i);
            if (mode) eliteTitles(state, i);
            if (mode) realTitle(state, i, 'league');
            if (mode) realTitle(state, i, 'cup');
            if (mode) keepLeague(state, i);
            if (mode) keepQualified(state, i);
            if (mode) secondaryCup(state, i);
            if (mode) keepContinental(state, i);
            if (mode) keepClubWorldCup(state, i);
            if (mode) thirdCup(state, i);
            if (mode) applyRealGames(state, i);
            if (mode && Array.isArray(season.awards)) {
                applyGoldenBoot(state, i);
                applyGoldenGlove(state, i);
            }
            if (mode) goldenBall(state, i);
            if (mode && Array.isArray(season.awards)) applyBallonDor(state, i);
            // (every mode: Copero's value only ever shows)
            seasonValue(state, i);
        }
        stats.seasonsSeen = seasons.length;
        saveStats();
    }
    // A career has started once its first season is played: from then on its OVR mode and boost are set
    // (judged on the season being played, so a click during the first season's animation already counts)
    const careerStarted = () => {
        const state = liveState || currentState;
        return !!state && Array.isArray(state.seasons) && state.seasons.length > 0;
    };
    /**
     * Finds the career state, patches it and returns it (or null if the
     * career is not on screen yet).
     */
    function applyPatch() {
        const containers = document.querySelectorAll('[data-career-phase]');
        if (containers.length === 0) return null;

        for (const container of containers) {
            const fiber = findReactFiber(container);
            if (!fiber) continue;

            // The game's club list never changes, so it is looked up once, as early as it can be found (on the name
            // screen), so the German clubs are renamed before Copero draws a card; renamed later, a redraw shows it (only
            // when one is on screen: a redraw hands Copero a new career object)
            const renamed = !liveTeams && (liveTeams = findCatalog(fiber)) && clubsRenamed;
            const found = findCareer(fiber);
            if (renamed && found && [found.state.currentTeamId, ...((found.state.currentEvent || {}).options || []).map(o => o && o.teamId)].some(id => GERMAN_NAMES[id])) forceRedraw = true;
            if (found) {
                lastPhase = container.getAttribute('data-career-phase');
                // Off limits' texts, in Copero's language for this career (it's picked before a career starts)
                if (sceneTextsSeed !== String(found.state.seed) && addSceneTexts(fiber)) sceneTextsSeed = String(found.state.seed);
                // Mid-animation the coming season is patched before the game shows it, so it needs no redraw
                const state = found.next || found.state;
                liveState = state;
                animating = !!found.next;
                animPhase = found.phase;
                celebration = found.celebration;
                // Copero's trophy animation shows its own picture; swap in ours where we drew one (the Superliga's is missing)
                if (Array.isArray(celebration)) for (const item of celebration) {
                    const own = item && ownPictureFor(item.assetUrl);
                    if (own) item.assetUrl = own;
                }
                changed = false;
                // Pop-ups about the coming season wait until the game shows it
                holdToasts = animating;
                try {
                    patchCareerState(state);
                } finally {
                    holdToasts = false;
                }
                if ((changed || forceRedraw) && !found.next) redraw(found.hook, state);
                forceRedraw = false;
                if (!found.next) syncCounters(state);
                // The Living world plays the coming season along with the game's animation (its results are worked out as
                // it starts, the reputations move once its trophies show); the panel, cards and Hall of Fame follow what's on screen
                updateWorld(state, seasonLanded());
                careerHook = found.hook;
                if (!animating) {
                    takeSnapshot(found.state);
                    flushToasts(found.state);
                }
                return found.state;
            }
        }
        return null;
    }
    // The career's mode: 'boost', or the Sandbox OVR cheat in use ('age' = Planned curve, 'max' = Always 99); null until one is picked
    function currentMode() {
        if (stats.picked === 'boost') return 'boost';
        if (stats.picked === 'sandbox') return config.forceOVR99 ? 'max' : 'age';
        return null;
    }
    // A Sandbox career: currentMode() gives its OVR choice, 'max' (Always 99) or 'age' (the planned curve)
    const isSandbox = (mode) => mode === 'max' || mode === 'age';
    // A Vanilla career: picked, or its first season played without a pick
    const vanillaCareer = () => stats.picked === 'vanilla' || (!stats.picked && careerStarted());

