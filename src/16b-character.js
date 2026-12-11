    // ========================================================================
    // Character traits (1.2.0): rolled with the talent like the playing traits, each a good or a bad side by its own
    // amount, so no two careers are alike. Most careers get one or two, some none
    // ========================================================================

    // [icon, name, what it does with amount n] for the good (`up`) and bad (`down`) side, the amounts a roll picks from
    // ([smallest, biggest]) and what a scout writes about each side
    const CHARACTER = {
        professionalism: { range: [10, 30],
            up: ['🧘', 'Model pro', n => 'You feel ' + n + '% less of every OVR drop, and you never age badly.', 'Lives like a monk.'],
            down: ['🍾', 'Party animal', n => 'You feel ' + n + '% more of every OVR drop, and the years catch up with you after 28.', 'Enjoys the nightlife a little too much.'] },
        consistency: { range: [30, 60],
            up: ['📏', 'Mr Reliable', n => 'Your seasons swing ' + n + '% less, good or bad.', 'You know what you get, every week.'],
            down: ['🎢', 'Streaky', n => 'Your seasons swing ' + n + '% more, good or bad.', 'Brilliant one week, invisible the next.'] },
        bigGame: { range: [2, 5],
            up: ['🔥', 'Clutch', n => 'Ballon d’Or voters rate your seasons higher (+' + n + ').', 'Shows real composure in big games.'],
            down: ['🫣', 'Bottler', n => 'Ballon d’Or voters rate your seasons lower (−' + n + ').', 'Goes quiet when the lights are brightest.'] },
        injuries: { range: [25, 50],
            up: ['🛡️', 'Durable', n => 'Injuries cost you ' + n + '% less OVR.', 'Hardly ever misses training.'],
            down: ['🩼', 'Fragile', n => 'Injuries cost you ' + n + '% more OVR.', 'The physios know them by name.'] },
        adaptability: { range: [30, 70],
            up: ['🧳', 'Globetrotter', n => n + '% of the moves that would be a bad fit settle fine.', 'Settles anywhere, any language.'],
            down: ['🏠', 'Homesick', n => 'Abroad, ' + n + '% of the moves that would be fine turn out a bad fit.', 'Struggles away from home.'] },
        ambition: { range: [25, 60],
            up: ['🚀', 'Ambitious', n => n + '% of transfer windows bring offers from clubs a level bigger.', 'Wants the biggest stage and says so.'],
            down: ['🛋️', 'Content', n => n + '% of transfer windows bring offers from clubs a level smaller.', 'Happy where they are.'] },
        loyalty: { range: [30, 70],
            up: ['💙', 'Loyal', n => 'A club you’ve played 3+ seasons for keeps you ' + n + '% of the time when your contract ends.', 'Kisses the badge and means it.'],
            down: ['💸', 'Mercenary', n => n + '% of the moves that would suit you turn out only fine.', 'Always has one eye on the next move.'] },
        versatility: { range: [30, 80],
            up: ['🔀', 'Versatile', n => 'Managers ask you to change position ' + n + '% more often.', 'Could play anywhere across the pitch.'],
            down: ['📌', 'One position', n => 'Managers ask you to change position ' + n + '% less often.', 'Only really at home in one role.'] },
        profile: { range: [15, 40],
            up: ['📸', 'Media darling', n => 'Your market value is ' + n + '% higher.', 'The cameras follow them everywhere.'],
            down: ['🕶️', 'Low profile', n => 'Your market value is ' + n + '% lower.', 'Nobody outside the club knows the name.'] }
    };
    // Each trait's chance of its good and its bad side in a roll (about 1.6 traits a career)
    const CHARACTER_CHANCE = { up: 0.11, down: 0.07 };
    function rollCharacter(rng) {
        const out = {};
        for (const key of Object.keys(CHARACTER)) {
            const roll = rng();
            const side = roll < CHARACTER_CHANCE.up ? 1 : roll < CHARACTER_CHANCE.up + CHARACTER_CHANCE.down ? -1 : 0;
            const [min, max] = CHARACTER[key].range;
            if (side) out[key] = side * (min + Math.floor(rng() * (max - min + 1)));
        }
        return out;
    }
    // A character trait's amount in this career: + for its good side, − for its bad side, 0 for none (Career only)
    const character = (key) => (currentMode() === 'boost' && Number((config.boostCharacter || {})[key])) || 0;
    // The roll's character traits: [[key, amount], ...]
    const characterTraits = (cfg) => Object.entries((cfg || config).boostCharacter || {}).filter(([key, value]) => CHARACTER[key] && value);
    // A character trait in words: [icon, name, what it does]
    function characterTrait(key, value) {
        if (!CHARACTER[key] || !value) return null;
        const [icon, name, help] = CHARACTER[key][value > 0 ? 'up' : 'down'];
        return [icon, name, help(Math.abs(value))];
    }
    // An injury's OVR cost, after Iron body and Durable / Fragile (`loss` either sign)
    const injuryCost = (loss) => Math.trunc(loss * (1 - character('injuries') / 100) / (perkOn('ironBody') ? 2 : 1));
    // How often managers ask you to change position (Versatile / One position)
    const versatile = () => 1 + character('versatility') / 100;

    /**
     * The scout report on a sealed Career roll: no numbers, only what the
     * scouts noticed. The level's line, then one line per character trait
     * for every `per` seasons played, up to `lines`. The same on every look.
     */
    const SCOUT = { per: 2, lines: 3 };
    function scoutReport(state) {
        const played = state && Array.isArray(state.seasons) ? state.seasons.length : 0;
        const traits = characterTraits().sort((a, b) => Math.abs(b[1]) / CHARACTER[b[0]].range[1] - Math.abs(a[1]) / CHARACTER[a[0]].range[1]);
        const shown = Math.min(SCOUT.lines, Math.floor(played / SCOUT.per), traits.length);
        return ['“' + sealedHint() + '”'].concat(traits.slice(0, shown).map(([key, value]) => '“' + CHARACTER[key][value > 0 ? 'up' : 'down'][3] + '”'));
    }
