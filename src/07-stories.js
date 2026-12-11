    // ========================================================================
    // Story scenes from Copero's debug panel: Off limits, release clause, a step up
    // ========================================================================

    // Two stories from Copero's debug panel, told with the clubs of any career (Boost and Sandbox), on a transfer window:
    // your club won't sell you to a rival that wants you ("Off limits", its barcelona_no), or a club of your country at
    // least as big as yours wants to build a superteam around you ("Superteam", its enzo_city). The chance a season brings
    // one where it fits (a decision of 1 / 2 / 3 seasons: 8 / 15 / 22%); each comes once a career at most, since Copero's
    // event plan counts it as its fan backlash or superteam story
    const SCENES = { chance: 0.08 };
    // Off limits has texts of its own, added to Copero's fan backlash variants (its barcelona_no is written for Atlético):
    // [title, description], with Copero's own {rival}
    const OFF_LIMITS = 'c99_off_limits';
    let sceneTextsSeed = '';  // The career whose texts have Off limits in them
    let sceneLang = 'en';     // The language of Copero's texts on screen (en, es or pt)
    // The superteam story's versions: below the top flight a bigger club a division up ("A step up", its Stay
    // card can go either way: the fans cheer or boo). In the top flight, so it differs from Copero's own superteam story,
    // a big club anywhere pays your release clause ("Release clause"): go, or turn it down and sign a new contract.
    // (c99_superteam: older careers that still carry it)
    const SUPERTEAM = 'c99_superteam';
    const STEP_UP = 'c99_step_up';
    const RELEASE = 'c99_release_clause';
    const SCENE_TEXTS = {
        en: { cheer: 'The fans sing your name', title: 'A step up', text: '{rival} want you a level up. Do you take the step?', stage: 'A bigger stage', stay: 'Stay, and the fans may cheer or boo you.',
            clause: 'Release clause', clauseText: '{rival} have paid your release clause. Take the move of a lifetime, or turn them down and sign a new contract: the fans would never forget it.',
            move: 'The move of a lifetime', renew: 'A new contract, and the fans’ love' },
        es: { cheer: 'La hinchada canta tu nombre', title: 'Un salto de categoría', text: '{rival} te quiere una categoría más arriba. ¿Das el salto?', stage: 'Un escenario más grande', stay: 'Si te quedás, la hinchada puede aplaudirte o abuchearte.',
            clause: 'Cláusula de rescisión', clauseText: '{rival} pagó tu cláusula de rescisión. Aceptá el pase de tu vida, o rechazalo y firmá un contrato nuevo: la hinchada nunca lo olvidaría.',
            move: 'El pase de tu vida', renew: 'Un contrato nuevo y el cariño de la hinchada' },
        pt: { cheer: 'A torcida canta seu nome', title: 'Um salto de divisão', text: '{rival} quer você uma divisão acima. Você dá o salto?', stage: 'Um palco maior', stay: 'Se ficar, a torcida pode aplaudir ou vaiar você.',
            clause: 'Multa rescisória', clauseText: '{rival} pagou sua multa rescisória. Aceite a transferência da sua vida, ou recuse e assine um contrato novo: a torcida nunca esqueceria.',
            move: 'A transferência da sua vida', renew: 'Um contrato novo e o carinho da torcida' }
    };
    const OFF_LIMITS_TEXTS = {
        en: ['{rival} is off limits', 'Your club refuses to sell you to {rival}, but they will let you leave for another club. If you stay, you will have to win the fans back.'],
        es: ['A {rival}, no', 'Tu club se niega a venderte a {rival}, pero te deja irte a otro club. Si te quedás, vas a tener que reconquistar a la hinchada.'],
        pt: ['Para {rival}, não', 'Seu clube se recusa a te vender para {rival}, mas deixa você sair para outro clube. Se ficar, vai ter que reconquistar a torcida.']
    };
    /**
     * Adds the Off limits texts to Copero's texts in the language on screen
     * (one object per language that Copero keeps for the whole visit): Copero's
     * fan backlash title and description of our own, its own "Stay and fight"
     * card. True once they're there.
     */
    function addSceneTexts(fiber) {
        const props = findProps(fiber, p => p.messages && p.messages.careerEvents && p.messages.careerEvents.fan_backlash);
        const backlash = props && props.messages.careerEvents.fan_backlash;
        if (props) careerMessages = props.messages;
        if (!backlash || !backlash.options || !backlash.options.stay_and_fight) return false;
        backlash.variants = backlash.variants || {};
        // The language from Copero's own version of the story
        const lang = { 'Al Barcelona no': 'es', 'Barcelona não': 'pt' }[(backlash.variants.barcelona_no || {}).title] || 'en';
        sceneLang = lang;
        if (!backlash.variants[OFF_LIMITS]) {
            const [title, description] = OFF_LIMITS_TEXTS[lang];
            backlash.variants[OFF_LIMITS] = { title: title, description: description, options: { stay_and_fight: backlash.options.stay_and_fight } };
        }
        const enzo = backlash.variants.enzo_city;
        if (!backlash.variants[RELEASE] && enzo && enzo.options && enzo.options.stay && enzo.options.join_club) {
            const words = SCENE_TEXTS[lang];
            // Two outcomes on the Stay card: the cheer, then Copero's own boo (Copero's club cards don't draw outcomes, so the
            // story's text says it too)
            const stay = { ...enzo.options.stay, positiveOutcome: { description: words.cheer } };
            backlash.variants[SUPERTEAM] = { ...enzo, description: enzo.description + ' ' + words.stay, options: { join_club: enzo.options.join_club, stay: stay } };
            backlash.variants[STEP_UP] = { title: words.title, description: words.text + ' ' + words.stay,
                options: { join_club: { label: enzo.options.join_club.label, positiveOutcome: { description: words.stage } }, stay: stay } };
            backlash.variants[RELEASE] = { title: words.clause, description: words.clauseText,
                options: { join_club: { label: enzo.options.join_club.label, positiveOutcome: { description: words.move } },
                    stay: { label: enzo.options.stay.label, positiveOutcome: { description: words.renew } } } };
        }
        return true;
    }
    /**
     * A transfer window can become one of the story scenes, decided once (the
     * same way on every pass): from 21 to 33, at a club where Copero plays you
     * as a starter or in rotation, not on loan or just after a ban. The scene
     * is a Copero fan backlash event:
     * - Off limits: the rival is your club's fierce rival (RIVALS) if it wants
     *   you, else a bigger club of your country that does; the cards are
     *   Copero's own "Stay and fight" (-2 OVR until the end of the stretch) and
     *   one of the window's other clubs.
     * - Release clause (the top flight; it was our own
     *   superteam story, too like Copero's): a bigger club anywhere that wants
     *   you pays your release clause; joining is a plain transfer (you're their
     *   big signing), Stay is a new contract (contractLeft: 3-4 seasons, so no
     *   club lets you go meanwhile) and the fans' love.
     * - A step up (below the top flight, instead of the superteam): a club of
     *   your country a division or more up that wants you; joining is a plain
     *   transfer, Stay the same cheer or boo.
     */
    function applyScene(state, event, mode) {
        if (event.type !== 'transfer' || event.c99Scene !== undefined || !mode || gameData.status !== 'ready') return;
        event.c99Scene = '';
        const player = state.player;
        const here = state.currentTeamId;
        const team = gameData.teams[here];
        const age = Number(player.age) || 0;
        const last = state.seasons[state.seasons.length - 1];
        const rng = careerRng(state, 'scene', event.id);
        if (!team || state.activeLoan || age < 21 || age > 33 || event.c99Options || (last && last.suspended) ||
            rng() >= 1 - Math.pow(1 - SCENES.chance, PERIOD_SEASONS[state.mode] || 2)) return;
        const keeper = playerRole(player) === 'goalkeeper';
        const role = squadRole((Number(player.overall) || 0) - clubLevel(here), keeper, 0);
        if (role !== 'starter' && role !== 'high_rotation') return;
        const done = (state.careerEventPlan && state.careerEventPlan.completedEventKeys) || [];
        const wants = marketBars(state, String(state.seed) + ':' + event.id, true);
        const code = (player.nationality || {}).fifa_code;
        const fits = (id) => id !== here && !!gameData.teams[id] && gameData.teams[id].country === team.country && (!CLUB_RULES[id] || CLUB_RULES[id] === code) && wants(id);
        // Copero's own rule for who can build a superteam (br): a club of your country as big at home and in the world
        const [home, , world] = repOf(here);
        // Copero only moves your club between divisions (teamTierOverrides); a bigger club plays in your division or above
        const tierNow = (id) => Number((state.teamTierOverrides || {})[id]) || gameData.teams[id].tier;
        const bigger = Object.keys(gameData.teams).filter(id => fits(id) && repOf(id)[0] >= home && repOf(id)[2] >= world && tierNow(id) <= tierNow(here));
        const lower = tierNow(here) > 1;
        const climb = lower ? Object.keys(gameData.teams).filter(id => fits(id) && tierNow(id) < tierNow(here)) : [];
        // A release clause: a top-flight club anywhere, bigger than yours (in the world, and at home and in Europe together),
        // that wants you; never your club's fierce rival (that's Off limits), never a club you've already played for (one you
        // just left paying to have you back made no sense)
        const played = new Set(state.seasons.map(season => season && season.teamId));
        const buyers = lower ? [] : Object.keys(gameData.teams).filter(id => id !== here && !played.has(id) && gameData.teams[id].tier === 1 && tierNow(id) === 1 &&
            (!CLUB_RULES[id] || CLUB_RULES[id] === code) && !RIVAL_PAIRS.has([here, id].sort().join('|')) &&
            repOf(id)[2] >= world && repOf(id)[0] + repOf(id)[1] > home + repOf(here)[1] && wants(id));
        const derby = RIVALS.filter(pair => pair.indexOf(here) >= 0).map(pair => (pair[0] === here ? pair[1] : pair[0])).filter(fits);
        const rival = derby[0] || (bigger.length ? weightedPick(bigger, id => Math.pow(2, repOf(id)[0] + repOf(id)[2]), rng) : null);
        const other = event.options.find(option => option && option.type === 'join_club' && option.teamId !== here && option.teamId !== rival);
        const scenes = [];
        if (rival && other && done.indexOf('fan_backlash') < 0) scenes.push('offLimits');
        // Once a career each: a step up (not after Copero's own superteam offer, the same story), a release clause
        const told = (key) => (state.log || []).some(entry => entry && entry.payload && entry.payload.variantKey === key);
        if (lower && climb.length && done.indexOf('rival_offer') < 0 && !told(STEP_UP)) scenes.push('stepUp');
        if (buyers.length && !told(RELEASE) && !told(SUPERTEAM)) scenes.push('release');
        if (!scenes.length) return;
        const scene = scenes[Math.floor(rng() * scenes.length)];
        const builder = scene === 'offLimits' ? rival : scene === 'stepUp' ? weightedPick(climb, id => Math.pow(2, repOf(id)[0] + repOf(id)[2]), rng)
            : weightedPick(buyers, id => Math.pow(2, repOf(id)[1] + repOf(id)[2]) * leaguePull(id), rng);
        event.c99Scene = scene;
        event.type = 'career_event';
        event.eventKey = 'fan_backlash';
        event.variantKey = scene === 'release' ? RELEASE : scene === 'stepUp' ? STEP_UP : OFF_LIMITS;
        event.rivalTeamId = builder;
        event.age = age;
        const stay = { id: 'c99-superteam-stay-' + here, type: 'stay', teamId: here, c99Scene: 'stay' };
        event.options.splice(0, event.options.length, ...(scene === 'release' ? [{ id: 'c99-release-' + builder, type: 'join_club', teamId: builder },
            { id: 'c99-release-stay-' + here, type: 'stay', teamId: here, c99Scene: 'renew' }]
            : scene === 'stepUp' ? [{ id: 'c99-step-up-' + builder, type: 'join_club', teamId: builder }, stay]
            : [{ id: 'fan_backlash-stay_and_fight', type: 'career_choice', eventKey: 'fan_backlash', optionKey: 'stay_and_fight' },
                { id: 'c99-off-limits-' + other.teamId, type: 'join_club', teamId: other.teamId }]));
        changed = true;
    }
    // How the fans take staying in the superteam story: true = they cheer (half the time, the same way for an event)
    const superteamCheer = (state, event) => careerRng(state, 'superteam-stay', event.id)() < 0.5;


    // ========================================================================
    // A new position: the manager's idea, or the years
    // ========================================================================

    // The moves a manager really tries (from -> the positions it can be): a striker out wide, a winger up front, a
    // centre-back at wing-back, a midfielder a line deeper or higher...
    const POSITION_MOVES = { ST: ['LW', 'RW', 'CAM'], LW: ['ST', 'LM', 'RW'], RW: ['ST', 'RM', 'LW'], CAM: ['CM', 'LW', 'RW', 'ST'], CM: ['CDM', 'CAM'],
        CDM: ['CB', 'CM'], CB: ['LB', 'RB', 'CDM'], LB: ['LM', 'CB'], RB: ['RM', 'CB'], LM: ['LW', 'LB'], RM: ['RW', 'RB'] };
    // Late in a career the pace goes, and the position moves on its own, a line at a time: wingers up front or inside,
    // wide midfielders inside or back, a playmaker deeper or up front, full-backs to the middle ([position, weight]). The
    // chance a season grows with age (`per` for every year from `from`), halved for a player still `sharp`, times
    // Versatility; at most `max` times a career
    const POSITION_DRIFT = { to: { LW: [['ST', 3], ['CAM', 2], ['LM', 1]], RW: [['ST', 3], ['CAM', 2], ['RM', 1]], LM: [['CM', 2], ['LB', 1], ['CAM', 1]],
        RM: [['CM', 2], ['RB', 1], ['CAM', 1]], CAM: [['CM', 1], ['ST', 1]], LB: [['CB', 1]], RB: [['CB', 1]], CM: [['CDM', 1]] }, from: 31, per: 0.02, sharp: 85, max: 1 };
    // Back to your own position (the one you started the career in): a new manager or a new club may play you there again,
    // `manager` of the time after a manager's move, `drift` after the years' one (only up to `driftAge`), never within
    // `cooldown` decisions of the last change
    const POSITION_BACK = { manager: 0.5, drift: 0.15, driftAge: 34, cooldown: 2 };
    // The manager's offer: on one of Copero's events (never an injury) from `from` to `to`, `chance` of them, at most `max`
    // a career (Boost and Sandbox)
    const POSITION_EVENT = { from: 20, to: 33, chance: 0.15, max: 2 };
    // Free photos (Pexels) for its two cards: the manager's tactics board, a player holding his position
    const POSITION_PHOTOS = {
        move: 'https://images.pexels.com/photos/30314825/pexels-photo-30314825.jpeg?auto=compress&cs=tinysrgb&w=600',
        stay: 'https://images.pexels.com/photos/6478369/pexels-photo-6478369.jpeg?auto=compress&cs=tinysrgb&w=600'
    };
    const POSITION_WORDS = {
        en: { GK: 'goalkeeper', CB: 'centre-back', LB: 'left-back', RB: 'right-back', CDM: 'defensive midfielder', CM: 'central midfielder', CAM: 'attacking midfielder',
            LM: 'left midfielder', RM: 'right midfielder', LW: 'left winger', RW: 'right winger', ST: 'striker',
            title: 'A new position', text: 'Your manager wants to try you as a {to}. Do you make the switch?',
            move: 'Play as a {to}', moved: 'A new role in the team', stay: 'Stay a {from}', stayed: 'You keep your place',
            drift: 'The years take a yard of pace: you play as a {to} now.', done: 'You’re a {to} now.',
            coach: 'Your new manager plays you as a {to} again.', club: 'Your new club plays you as a {to} again.' },
        es: { GK: 'arquero', CB: 'central', LB: 'lateral izquierdo', RB: 'lateral derecho', CDM: 'volante central', CM: 'mediocampista', CAM: 'enganche',
            LM: 'volante izquierdo', RM: 'volante derecho', LW: 'extremo izquierdo', RW: 'extremo derecho', ST: 'delantero centro',
            title: 'Una nueva posición', text: 'Tu entrenador quiere probarte como {to}. ¿Te animás al cambio?',
            move: 'Jugar de {to}', moved: 'Un nuevo rol en el equipo', stay: 'Seguir de {from}', stayed: 'Mantenés tu lugar',
            drift: 'Los años te quitan velocidad: ahora jugás de {to}.', done: 'Ahora sos {to}.',
            coach: 'Tu nuevo entrenador te vuelve a poner de {to}.', club: 'En tu nuevo club volvés a jugar de {to}.' },
        pt: { GK: 'goleiro', CB: 'zagueiro', LB: 'lateral esquerdo', RB: 'lateral direito', CDM: 'volante', CM: 'meio-campista', CAM: 'meia ofensivo',
            LM: 'meia esquerda', RM: 'meia direita', LW: 'ponta esquerda', RW: 'ponta direita', ST: 'centroavante',
            title: 'Uma nova posição', text: 'Seu técnico quer testar você como {to}. Topa a mudança?',
            move: 'Jogar de {to}', moved: 'Um novo papel no time', stay: 'Seguir de {from}', stayed: 'Você mantém seu lugar',
            drift: 'Os anos tiram um pouco da velocidade: agora você joga de {to}.', done: 'Agora você é {to}.',
            coach: 'Seu novo técnico volta a escalar você de {to}.', club: 'No seu novo clube você volta a jogar de {to}.' }
    };
    const POSITION_EVENT_KEY = 'c99_position';
    const positionWords = () => POSITION_WORDS[sceneLang] || POSITION_WORDS.en;
    const fillPosition = (text, from, to) => text.replace('{from}', positionWords()[from] || from).replace('{to}', positionWords()[to] || to);
    /**
     * One of Copero's events can become the manager's idea of a new position
     * (decided once per event): two cards, move or stay. Copero shows it with
     * texts of our own (its careerEvents gets a c99_position entry for it), and
     * plays either card as its plain extra training turned down, which costs
     * nothing (decisionClick); a move takes effect when the next stretch starts
     * (applyPositionMove). Copero's own position change always becomes it, with
     * a real position to go to, and keeps its effects (starter, -2 for a while).
     */
    function applyPositionEvent(state, event, mode) {
        if (event.type !== 'career_event' || event.c99Position !== undefined || !mode || event.eventKey === 'injury' || event.c99Scene) return;
        event.c99Position = null;
        const player = state.player;
        const moves = POSITION_MOVES[player.position];
        const age = Number(player.age) || 0;
        const messages = careerMessages && careerMessages.careerEvents;
        const copero = event.eventKey === 'position_change' && messages && messages.position_change;
        if (!moves || !messages) return;
        const rng = careerRng(state, 'position', event.id);
        if (!copero && (age < POSITION_EVENT.from || age > POSITION_EVENT.to || state.activeLoan || stats.positionsAsked >= POSITION_EVENT.max || rng() >= POSITION_EVENT.chance * versatile())) return;
        const home = stats.positionHome;
        const to = home && home !== player.position && ROLE_OF[home] && rng() < 0.5 ? home : moves[Math.floor(rng() * moves.length)];
        const words = positionWords();
        // Copero's own event: its outcome lines (in its language) under our cards
        const outcomes = (key, line) => (copero ? { ...copero.options[key] } : { positiveOutcome: { description: line } });
        messages[POSITION_EVENT_KEY] = {
            title: words.title, description: fillPosition(words.text, player.position, to),
            options: { move: { ...outcomes('accept', words.moved), label: fillPosition(words.move, player.position, to) },
                stay: { ...outcomes('reject', words.stayed), label: fillPosition(words.stay, player.position, to) } }
        };
        event.c99Position = { from: player.position, to: to, copero: !!copero };
        stats.positionsAsked++;
        saveStats();
        event.eventKey = POSITION_EVENT_KEY;
        delete event.variantKey;
        event.options.splice(0, event.options.length,
            { id: 'c99-position-move-' + event.id, type: 'career_choice', eventKey: POSITION_EVENT_KEY, optionKey: 'move', c99Position: to },
            { id: 'c99-position-stay-' + event.id, type: 'career_choice', eventKey: POSITION_EVENT_KEY, optionKey: 'stay', c99Position: '' });
        changed = true;
    }
    // A card of that event, pressed: Copero plays it as its own position change, or as its extra training turned down
    // (no cost); a move is remembered
    function playPosition(state, event, option, set) {
        const copero = event.c99Position.copero;
        const key = copero ? 'position_change' : 'training_extra';
        set(event, 'eventKey', key);
        set(option, 'eventKey', key);
        set(option, 'optionKey', copero && option.c99Position ? 'accept' : 'reject');
        if (!option.c99Position) return;
        stats.positionMove = { step: Number(state.step) + 1, to: option.c99Position };
        saveStats();
    }
    // Copero's position and its role for it (Copero's stats and odds go by the role)
    function setPosition(state, to) {
        const player = state.player;
        if (!player || player.position === to || !ROLE_OF[to]) return;
        player.position = to;
        player.role = ROLE_OF[to];
        changed = true;
    }
    /**
     * The position changes: a move the manager asked for and you took, once
     * the stretch it was for has started; and late in a career, now and then,
     * the years move it on their own (POSITION_DRIFT), with a pop-up. Boost
     * and Sandbox.
     */
    function applyPositionMove(state, mode) {
        const player = state.player;
        // (a career the script first sees mid-way: its position then counts as its own)
        if (mode && !stats.positionHome && player && ROLE_OF[player.position]) {
            stats.positionHome = player.position;
            saveStats();
        }
        const move = stats.positionMove;
        if (move && Number(state.step) >= move.step) {
            stats.positionMove = null;
            saveStats();
            if (mode) {
                setPosition(state, move.to);
                notePositionChange(state, move.to === stats.positionHome ? 'back' : 'manager');
                news(fillPosition(positionWords().done, move.to, move.to), 'swap');
            }
        }
        const event = state.currentEvent;
        if (!mode || !event || event.c99Drift !== undefined) return;
        event.c99Drift = false;
        if (positionBack(state, event)) return;
        const age = Number(player.age) || 0;
        const ways = POSITION_DRIFT.to[player.position];
        if (!ways || age < POSITION_DRIFT.from || stats.positionsDrifted >= POSITION_DRIFT.max || positionCooling(state)) return;
        const rng = careerRng(state, 'drift', event.id);
        if (rng() >= driftChance(age, Number(player.overall) || 0, PERIOD_SEASONS[state.mode] || 2)) return;
        const to = weightedPick(ways.map(([key]) => key), key => ways.find(([k]) => k === key)[1], rng);
        event.c99Drift = true;
        stats.positionsDrifted++;
        setPosition(state, to);
        notePositionChange(state, 'drift');
        news(fillPosition(positionWords().drift, to, to), 'swap');
    }
    // The chance the years move the position at a decision covering `seasons` seasons from `age`
    function driftChance(age, ovr, seasons) {
        const perSeason = Math.min(0.5, POSITION_DRIFT.per * (age - POSITION_DRIFT.from + 1) * (ovr >= POSITION_DRIFT.sharp ? 0.5 : 1) * versatile());
        return 1 - Math.pow(1 - perSeason, seasons);
    }
    // The last change of position: when, at which club, under which manager and why (manager / drift / back)
    function notePositionChange(state, why) {
        const club = state.currentTeamId;
        const coach = clubManager(state, club, Math.max(0, state.seasons.length - 1));
        stats.positionChanged = { step: Number(state.step) || 0, club: String(club || ''), coach: coach ? coach.manager.name : '', why: why };
        saveStats();
    }
    const positionCooling = (state) => !!stats.positionChanged && (Number(state.step) || 0) - stats.positionChanged.step < POSITION_BACK.cooldown;
    // Away from your own position: a new club or a new manager may play you there again (once per decision)
    function positionBack(state, event) {
        const player = state.player;
        const home = stats.positionHome;
        const last = stats.positionChanged;
        if (!home || player.position === home || !ROLE_OF[home] || !last || positionCooling(state)) return false;
        const club = String(state.currentTeamId || '');
        const coach = clubManager(state, club, Math.max(0, state.seasons.length - 1));
        const newClub = club !== last.club;
        if (!newClub && !(coach && coach.manager.name !== last.coach)) return false;
        const odds = last.why === 'drift' ? ((Number(player.age) || 0) <= POSITION_BACK.driftAge ? POSITION_BACK.drift : 0) : POSITION_BACK.manager;
        if (careerRng(state, 'position-back', event.id)() >= odds * versatile()) return false;
        event.c99Drift = true;
        setPosition(state, home);
        notePositionChange(state, 'back');
        news(fillPosition(positionWords()[newClub ? 'club' : 'coach'], home, home), 'swap');
        return true;
    }
    // The photos on the event's two cards (Copero has none for it): put in its picture slot, over the "?" it shows there
    function positionPhotos(state) {
        const event = state && state.currentEvent;
        if (!event || !event.c99Position || !Array.isArray(event.options)) return;
        const grid = decisionGrid(event.options.length);
        if (!grid) return;
        event.options.forEach((option, i) => {
            const card = grid.children[i];
            const media = card && card.querySelector('button > div > div.absolute.z-0');
            if (!media || media.querySelector('.c99-photo')) return;
            const placeholder = media.firstElementChild;
            if (placeholder && placeholder.tagName !== 'IMG') placeholder.style.display = 'none';
            const photo = el('img', 'c99-photo c99-own absolute inset-0 block h-full w-full max-w-full rounded-none object-cover shadow-sm dark:shadow-none dark:border dark:border-border/20 lg:relative lg:inset-auto lg:max-h-full lg:rounded-lg');
            photo.src = POSITION_PHOTOS[option.c99Position ? 'move' : 'stay'];
            photo.alt = '';
            media.prepend(photo);
        });
    }
