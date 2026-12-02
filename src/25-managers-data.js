    // ========================================================================
    // Real managers, from Wikipedia
    // ========================================================================

    // Managers: real ones. Every club starts with its real manager and every national team with its real head coach;
    // a club or country that changes manager hires a real one who is out of work. Stars (1-5) come from the size of the
    // club (or country) they run or last ran, nothing else about the person.

    // Read from English Wikipedia on 3 November 2026 (CC BY-SA 4.0): each league's 2026-27 (or 2026) season article,
    // its "Personnel" and "Managerial changes" tables and the season before's (e.g. "2026–27 La Liga"), and "List of
    // current national association football team managers". A few small leagues have no table there (Panama, Costa Rica,
    // Honduras, South Africa, Argentina's lower leagues…): their clubs start with an out-of-work manager instead.
    // Made by a build script outside this file (CLAUDE.md, Managers): re-run it to bring the data up to date.
    // REAL_CLUB_MANAGERS: club id|FIFA code of the manager's country ('' when Wikipedia gives none)|name
    // REAL_NATION_MANAGERS: national team's FIFA code|manager's country|name
    // FREE_MANAGERS: country|name|the Copero club he last ran (left it, or ran it last season, and has no job now)
    const REAL_CLUB_MANAGERS = `
@include data/club-managers.txt
`;
    const REAL_NATION_MANAGERS = `
@include data/nation-managers.txt
`;
    const FREE_MANAGERS = `
@include data/free-managers.txt
`;
    // Today's players who could be managing by the second half of a career (twenty-second round, Chirp): 300 famous
    // players born 1983-1996 who have never managed (and aren't in the lists above), read from English Wikipedia on
    // 7 Nov 2026 (their infoboxes; CC BY-SA 4.0): `country|name|the club he's most tied to (his longest spell)|born`.
    // From the 100+ caps list and a sample of the big leagues' players, most famous first (article length), at most 24 a
    // country. Each one starts coaching at 38-44 (seeded per career, coachDebut) and joins the out-of-work managers
    const FUTURE_MANAGERS = `
@include data/future-managers.txt
`;

