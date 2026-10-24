// Player Service: Handles fetching player overview with automatic fallback
// Tries backend API first, and if unavailable/404, directly queries CrickAPI + Mapping API.

export function getFormatLabel(st, ft) {
  const s = Number(st);
  const f = Number(ft);
  if (s === 1) {
    if (f === 1) return 'ODI';
    if (f === 2) return 'T20I';
    if (f === 3) return 'Test';
    return 'International';
  }
  if (s === 5) return 'IPL';
  if (s === 2) return 'First Class';
  if (s === 3) return 'List A';
  if (s === 4 || s === 27) return 'T20';
  return `Format (${s}-${f})`;
}

function calculateAge(dobTimestamp) {
  if (!dobTimestamp) return '';
  const dob = new Date(Number(dobTimestamp));
  if (isNaN(dob.getTime())) return '';
  const diffMs = Date.now() - dob.getTime();
  const ageDt = new Date(diffMs);
  const years = Math.abs(ageDt.getUTCFullYear() - 1970);
  return `${years} yrs`;
}

function formatBirthDate(dobTimestamp) {
  if (!dobTimestamp) return '';
  const d = new Date(Number(dobTimestamp));
  if (isNaN(d.getTime())) return '';
  const day = d.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function capitalizeWords(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function cleanBio(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const matches = raw.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);
  if (!matches || !matches.length) {
    const txt = raw.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    return txt ? [txt] : [];
  }
  return matches
    .map((p) => p.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

// Client-side fallback transformer in case backend is unreachable
async function fetchDirectPlayerOverview(pf) {
  const overviewRes = await fetch('https://stats.crickapi.com/player/getPlayerOverview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pf }),
  });
  const rawData = await overviewRes.json();
  if (!rawData || !rawData.a) throw new Error('Player data not found');

  const bsi = rawData.a?.bsi || {};
  const sts = rawData.a?.sts || {};
  const btList = Array.isArray(sts.bt) ? sts.bt : [];
  const blList = Array.isArray(sts.bl) ? sts.bl : [];
  const btf = Array.isArray(rawData.c?.btf) ? rawData.c.btf : [];
  const bof = Array.isArray(rawData.c?.bof) ? rawData.c.bof : [];
  const teamsHistory = Array.isArray(rawData.d) ? rawData.d : [];
  const mediaList = Array.isArray(rawData.t) ? rawData.t : [];

  // Team mapping
  const teamKeySet = new Set();
  btf.forEach((it) => {
    if (it.vs) teamKeySet.add(String(it.vs));
    if (it.t1f) teamKeySet.add(String(it.t1f));
    if (it.t2f) teamKeySet.add(String(it.t2f));
  });
  bof.forEach((it) => {
    if (it.vs) teamKeySet.add(String(it.vs));
    if (it.t1f) teamKeySet.add(String(it.t1f));
    if (it.t2f) teamKeySet.add(String(it.t2f));
  });
  teamsHistory.forEach((it) => {
    if (it.tf) teamKeySet.add(String(it.tf));
  });

  const teamKeys = [...teamKeySet].filter(Boolean);
  const teamMap = {};

  try {
    const mapRes = await fetch('https://oc.crickapi.com/mapping/getHomeMapData', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: [pf], s: [], u: [], v: [], t: teamKeys, lc: 'en' }),
    });
    const mapData = await mapRes.json();
    (mapData?.t || []).forEach((t) => {
      if (t?.f_key) teamMap[String(t.f_key)] = t;
    });
  } catch (e) {
    console.warn('Direct mapping fallback warning:', e);
  }

  const getTeamObj = (key) => {
    const t = teamMap[String(key)];
    return {
      key,
      name: t?.n || key,
      shortName: t?.sn || key,
      flag: `https://cricketvectors.akamaized.net/country/flags/${key}.png`,
    };
  };

  const fullName = bsi.fn || pf;
  const nameParts = fullName.trim().split(/\s+/);
  const firstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : fullName;
  const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

  let primaryTeam = null;
  const intlTeam = teamsHistory.find((t) => Number(t.st) === 1);
  if (intlTeam?.tf) {
    primaryTeam = getTeamObj(intlTeam.tf);
  } else if (teamsHistory[0]?.tf) {
    primaryTeam = getTeamObj(teamsHistory[0].tf);
  }

  const roleName =
    bsi.rl === 2 || (bsi.bts && bsi.bwl)
      ? 'All-rounder'
      : bsi.rl === 3
      ? 'Bowler'
      : bsi.rl === 0
      ? 'Wicketkeeper'
      : 'Batter';

  const headerRoleStyle = bsi.bts
    ? `${capitalizeWords(bsi.bts)} ${roleName === 'All-rounder' ? 'Batter' : roleName}`
    : roleName;

  const recentBatting = btf.map((item) => {
    const oppTeam = item.vs ? getTeamObj(item.vs) : null;
    const vsLabel = oppTeam?.shortName || oppTeam?.name || item.vs || '';
    return {
      runs: item.r ?? 0,
      balls: item.b ?? 0,
      notOut: item.di === 0,
      displayScore: `${item.r ?? 0} (${item.b ?? 0})${item.di === 0 ? ' *' : ''}`,
      vs: vsLabel,
      vsFlag: oppTeam?.flag || '',
      format: item.fo || getFormatLabel(item.st, item.mt),
      subLabel: `vs ${vsLabel}, ${item.fo || ''}`,
      date: item.dt,
      matchKey: item.mf,
      innings: item.inn,
    };
  });

  const recentBowling = bof.map((item) => {
    const oppTeam = item.vs ? getTeamObj(item.vs) : null;
    const vsLabel = oppTeam?.shortName || oppTeam?.name || item.vs || '';
    return {
      wickets: item.b ?? 0,
      runs: item.r ?? 0,
      displayFigures: `${item.b ?? 0}-${item.r ?? 0}`,
      vs: vsLabel,
      vsFlag: oppTeam?.flag || '',
      format: item.fo || '',
      subLabel: `vs ${vsLabel}, ${item.fo || ''}`,
      date: item.dt,
      matchKey: item.mf,
      innings: item.inn,
    };
  });

  const careerBatting = btList.map((row) => {
    const s = row.s || {};
    const format = getFormatLabel(row.st, row.ft);
    return {
      format,
      st: row.st,
      ft: row.ft,
      mat: s.m ?? 0,
      inn: s.i ?? 0,
      r: s.r ?? 0,
      hundreds: s.hd ?? 0,
      fifties: s.ff ?? 0,
      hs: s.hs ?? 0,
      hsMatchKey: s.hsm?.mf || null,
      sr: s.sr !== undefined && s.sr !== null ? Number(s.sr).toFixed(2) : '0.00',
      avg: s.av !== undefined && s.av !== null ? Number(s.av).toFixed(2) : '0.00',
      fours: s.fr ?? 0,
      sixes: s.sx ?? 0,
      ducks: s.du ?? 0,
    };
  });

  const careerBowling = blList.map((row) => {
    const s = row.s || {};
    const format = getFormatLabel(row.st, row.ft);
    return {
      format,
      st: row.st,
      ft: row.ft,
      mat: s.m ?? 0,
      inn: s.i ?? 0,
      w: s.w ?? 0,
      econ: s.ec !== undefined && s.ec !== null ? Number(s.ec).toFixed(2) : '0.00',
      avg: s.bav !== undefined && s.bav !== null ? Number(s.bav).toFixed(2) : '0.00',
      best: s.bf || '–',
      w3: s.w3 ?? 0,
      w5: s.w5 ?? 0,
      sr: s.bsr !== undefined && s.bsr !== null ? Number(s.bsr).toFixed(2) : '0.00',
    };
  });

  const debutMap = new Map();
  btList.forEach((row) => {
    if (row.s?.btd) {
      const fmt = getFormatLabel(row.st, row.ft);
      debutMap.set(fmt, {
        format: fmt,
        label: `${fmt} Debut`,
        matchDesc: row.s.btd,
        matchKey: row.s.btdm?.mf || null,
        meta: row.s.btdm || null,
      });
    }
  });

  blList.forEach((row) => {
    const fmt = getFormatLabel(row.st, row.ft);
    if (!debutMap.has(fmt) && row.s?.bod) {
      debutMap.set(fmt, {
        format: fmt,
        label: `${fmt} Debut`,
        matchDesc: row.s.bod,
        matchKey: row.s.bodm?.mf || null,
        meta: row.s.bodm || null,
      });
    }
  });

  return {
    player: {
      key: pf,
      name: fullName,
      shortName: fullName,
      image: `https://cricketvectors.akamaized.net/players/org/${encodeURIComponent(pf)}.png`,
      avatarOrg: `https://cricketvectors.akamaized.net/players/org/${encodeURIComponent(pf)}.png`,
    },
    basicInfo: {
      name: fullName,
      firstName,
      lastName,
      gender: bsi.g === 1 ? 'Female' : 'Male',
      birthDate: formatBirthDate(bsi.dob),
      dobRaw: bsi.dob,
      age: calculateAge(bsi.dob),
      birthPlace: bsi.pob || '–',
      height: bsi.h || '–',
      nationality: bsi.n || primaryTeam?.name || '–',
      primaryTeamKey: primaryTeam?.key || '',
      primaryTeamCode: primaryTeam?.shortName || '',
      primaryTeamFlag: primaryTeam?.flag || '',
      primaryTeamJersey: primaryTeam?.key ? `https://cricketvectors.akamaized.net/jersey/limited/org/${primaryTeam.key}.png` : '',
      role: roleName,
      headerRole: headerRoleStyle,
      battingStyle: capitalizeWords(bsi.bts) || '–',
      bowlingStyle: capitalizeWords(bsi.bwl) || '–',
      teams: bsi.tm || '–',
      bioParagraphs: cleanBio(bsi.p),
      bioHtml: bsi.p || '',
    },
    recentForm: {
      batting: recentBatting,
      bowling: recentBowling,
    },
    careerStats: {
      batting: careerBatting,
      bowling: careerBowling,
    },
    debuts: Array.from(debutMap.values()),
    teams: teamsHistory.map((th) => ({
      team: getTeamObj(th.tf),
      endDate: th.ed,
      format: getFormatLabel(th.st, th.ft),
    })),
    media: mediaList
      .filter((m) => m && (m.url || m.url2))
      .map((m) => ({
        id: m.pid,
        url: m.url || m.url2,
        url2: m.url2 || m.url,
        isVideo: Boolean(m.play),
      })),
  };
}

export async function fetchPlayerOverview(playerKey) {
  const pf = String(playerKey || '').trim();
  if (!pf) throw new Error('Invalid player key');

  // Try local backend first, then remote backend
  const candidates = [
    `http://localhost:5001/api/player/${encodeURIComponent(pf)}`,
    `https://cricdate-bnd.onrender.com/api/player/${encodeURIComponent(pf)}`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
      if (res.ok) {
        const data = await res.json();
        if (data && data.player && data.careerStats) {
          return data;
        }
      }
    } catch {}
  }

  // Graceful fallback to direct CrickAPI call if backend is not yet updated/reachable
  return await fetchDirectPlayerOverview(pf);
}
