const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const ESPN_API_BASE = 'https://site.web.api.espn.com/apis/site/v2/sports/cricket/8048/summary';
const ESPN_SERIES_URL = 'https://www.espn.com/cricket/scores/series/8048/season/2026/ipl';
const SERIES_ID = '8048';

const TEAM_CODE_MAP = {
  'Chennai Super Kings': 'CSK',
  'Delhi Capitals': 'DC',
  'Gujarat Titans': 'GT',
  'Kolkata Knight Riders': 'KKR',
  'Lucknow Super Giants': 'LSG',
  'Mumbai Indians': 'MI',
  'Punjab Kings': 'PBKS',
  'Rajasthan Royals': 'RR',
  'Royal Challengers Bengaluru': 'RCB',
  'Royal Challengers Bangalore': 'RCB',
  'Sunrisers Hyderabad': 'SRH'
};

function getTeamCode(teamName) {
  if (!teamName) return '';
  for (const [fullName, code] of Object.entries(TEAM_CODE_MAP)) {
    if (teamName.includes(fullName) || fullName.includes(teamName)) return code;
  }
  return teamName;
}

/**
 * Fetch JSON from ESPN API for a given match.
 */
async function fetchMatchData(matchId) {
  const url = `${ESPN_API_BASE}?contentorigin=espn&event=${matchId}&lang=en&region=in`;
  const response = await axios.get(url, {
    headers: { 'User-Agent': USER_AGENT },
    timeout: 30000
  });
  return response.data;
}

/**
 * Extract a flat stats map from a linescore's statistics.categories[].stats[].
 */
function extractStats(linescore) {
  const stats = {};
  const categories = linescore?.statistics?.categories || [];
  for (const cat of categories) {
    for (const stat of (cat.stats || [])) {
      stats[stat.name] = stat.value;
    }
  }
  return stats;
}

/**
 * Extract outDetails from a linescore — checks both inner and outer paths.
 */
function extractOutDetails(linescore) {
  // Outer path: ls.statistics.batting.outDetails
  if (linescore?.statistics?.batting?.outDetails) {
    return linescore.statistics.batting.outDetails;
  }
  // Inner path: ls.linescores[0].statistics.batting.outDetails
  const inner = linescore?.linescores?.[0];
  if (inner?.statistics?.batting?.outDetails) {
    return inner.statistics.batting.outDetails;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────
// FUNCTION 1: fetchCompletedMatchIds
// ─────────────────────────────────────────────────────────────────────

/**
 * Scrape the ESPN series listing page to find completed match IDs.
 * Falls back to HTML scraping because the series page is server-rendered.
 */
async function fetchCompletedMatchIds() {
  try {
    console.log('Fetching series page:', ESPN_SERIES_URL);
    const response = await axios.get(ESPN_SERIES_URL, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 30000
    });
    const html = response.data;
    const $ = cheerio.load(html);

    const matches = [];

    // Find all scorecard links — these are completed matches
    $('a[href*="/scorecard/"]').each((_, el) => {
      const href = $(el).attr('href');
      if (!href) return;

      const scorecardMatch = href.match(/\/scorecard\/(\d+)\//);
      if (!scorecardMatch) return;

      const matchId = scorecardMatch[1];
      if (matches.find(m => m.matchId === matchId)) return;

      const fullUrl = href.startsWith('http')
        ? href
        : `https://www.espn.com${href.startsWith('/') ? '' : '/'}${href}`;

      // Extract slug-based info from URL
      const slugMatch = href.match(/\/scorecard\/\d+\/(.+)/);
      const slug = slugMatch ? slugMatch[1] : '';

      // Try to extract match number from slug (e.g. "1st-match", "2nd-match")
      const matchNumMatch = slug.match(/(\d+(?:st|nd|rd|th)-match)/i);
      const matchNumber = matchNumMatch ? matchNumMatch[1].replace('-', ' ') : '';

      matches.push({
        matchId,
        url: fullUrl,
        matchNumber,
        slug
      });
    });

    console.log(`Found ${matches.length} completed matches`);
    return matches;
  } catch (err) {
    console.error('Error fetching completed match IDs:', err.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────────
// FUNCTION 2: scrapeScorecard
// ─────────────────────────────────────────────────────────────────────

/**
 * Fetch and parse a full scorecard from the ESPN JSON API.
 * Returns structured data for all players in the match.
 */
async function scrapeScorecard(matchId) {
  try {
    console.log(`Fetching scorecard for match ${matchId} via ESPN API`);
    const data = await fetchMatchData(matchId);

    // ── Header / match info ──
    const comp = data.header?.competitions?.[0];
    const competitors = comp?.competitors || [];

    const team1Name = competitors[0]?.team?.displayName || '';
    const team2Name = competitors[1]?.team?.displayName || '';
    const team1Code = competitors[0]?.team?.abbreviation || getTeamCode(team1Name);
    const team2Code = competitors[1]?.team?.abbreviation || getTeamCode(team2Name);
    const team1Score = competitors[0]?.score || '';
    const team2Score = competitors[1]?.score || '';

    // Match number from comp.description (e.g. "1st Match", "2nd Match")
    const compDesc = comp?.description || '';
    const matchNumMatch = compDesc.match(/(\d+)/);
    const matchNumber = matchNumMatch ? parseInt(matchNumMatch[1]) : null;

    // Result summary — from the competition status block (near "state":"post")
    const fullJson = JSON.stringify(data);
    let result = '';
    // Look for summary near the competition status block which has "state":"post"
    const statusMatch = fullJson.match(/"summary"\s*:\s*"([^"]+)"\s*,\s*"type"\s*:\s*\{[^}]*"state"\s*:\s*"post"/);
    if (statusMatch) {
      result = statusMatch[1];
    } else {
      // Fallback: look for "won by" or "tied" patterns in any summary field
      const wonMatch = fullJson.match(/"summary"\s*:\s*"([^"]*(?:won by|tied|no result)[^"]*)"/i);
      if (wonMatch) {
        result = wonMatch[1];
      }
    }

    // ── Venue ──
    const venue = data.gameInfo?.venue?.fullName || '';

    // ── Match date ──
    let matchDate = '';
    const matchdaysNote = (data.notes || []).find(n => n.type === 'matchdays');
    if (matchdaysNote) {
      matchDate = matchdaysNote.text || '';
    }

    // ── MOTM ──
    let motm = { playerName: '', espnId: '' };
    try {
      const motmMatch = fullJson.match(/"name"\s*:\s*"playerOfTheMatch"\s*,\s*"playerId"\s*:\s*(\d+)/);
      if (motmMatch) {
        const motmId = motmMatch[1];
        motm.espnId = motmId;
        // Find the player name from rosters
        for (const roster of (data.rosters || [])) {
          for (const p of (roster.roster || [])) {
            if (String(p.athlete?.id) === motmId) {
              motm.playerName = p.athlete.displayName;
              break;
            }
          }
          if (motm.playerName) break;
        }
      }
    } catch (err) {
      console.error('Error extracting MOTM:', err.message);
    }

    // ── Impact Player Subs ──
    const impactPlayerSubs = [];
    try {
      const notes = data.notes || [];
      for (const note of notes) {
        if (note.type !== 'matchnote') continue;
        const text = note.text || '';
        // Pattern: "Impact player Sub: {PlayerIn} in for {PlayerOut} ({TeamName} Innings, X.X overs)"
        const impactMatch = text.match(/Impact player Sub:\s*(.+?)\s+in for\s+(.+?)\s*\(/i);
        if (impactMatch) {
          const playerIn = impactMatch[1].trim();
          const playerOut = impactMatch[2].trim();
          // Extract team from surrounding text
          let team = '';
          for (const teamName of Object.keys(TEAM_CODE_MAP)) {
            if (text.includes(teamName)) {
              team = teamName;
              break;
            }
          }
          impactPlayerSubs.push({ playerIn, playerOut, team });
        }
      }
    } catch (err) {
      console.error('Error extracting impact subs:', err.message);
    }

    // ── Per-player stats from rosters ──
    const playerStats = [];
    try {
      for (const roster of (data.rosters || [])) {
        const teamName = roster.team?.displayName || '';
        const teamCode = roster.team?.abbreviation || getTeamCode(teamName);

        for (const p of (roster.roster || [])) {
          const espnName = p.athlete?.displayName || '';
          const espnBattingName = p.athlete?.battingName || '';
          const espnId = String(p.athlete?.id || '');

          // Aggregate stats across all periods (innings)
          let battingStats = null;
          let bowlingStats = null;
          let fieldingStats = { catches: 0, caughtFielder: 0, caughtKeeper: 0, runOuts: 0, stumpings: 0, isSubFielder: false };
          let dismissalString = '';
          let dismissed = false;
          let dnb = true; // assume DNB until we find batting data

          for (const ls of (p.linescores || [])) {
            const stats = extractStats(ls);

            // Also check inner linescores for deeper stat nesting
            const innerStats = {};
            for (const inner of (ls.linescores || [])) {
              const is = extractStats(inner);
              for (const [k, v] of Object.entries(is)) {
                innerStats[k] = v;
              }
            }

            // Merge: prefer inner stats when available (they have batting-specific fields)
            const merged = { ...stats, ...innerStats };

            // ── Batting ──
            if (merged.batted && Number(merged.batted) > 0) {
              dnb = false;
              battingStats = {
                runs: Number(merged.runs) || 0,
                ballsFaced: Number(merged.ballsFaced) || 0,
                fours: Number(merged.fours) || 0,
                sixes: Number(merged.sixes) || 0,
                strikeRate: Number(merged.strikeRate) || 0,
                dismissed: false,
                dnb: false
              };

              // Dismissal
              const dismissalCard = merged.dismissalCard;
              if (dismissalCard && typeof dismissalCard === 'string' && dismissalCard !== 'not out') {
                battingStats.dismissed = true;
                dismissed = true;
              }

              // Get full dismissal string from outDetails
              const outDetails = extractOutDetails(ls);
              if (outDetails) {
                dismissalString = outDetails.shortText || '';
              } else {
                dismissalString = (typeof dismissalCard === 'string') ? dismissalCard : '';
              }
            }

            // ── Bowling ──
            if (merged.inningsBowled && Number(merged.inningsBowled) > 0) {
              const overs = Number(merged.overs) || 0;
              const balls = Number(merged.balls) || 0;
              bowlingStats = bowlingStats || {
                overs: 0, wickets: 0, runsConceded: 0, maidens: 0, dotBalls: 0,
                ballsBowled: 0, economy: 0
              };
              bowlingStats.overs += overs;
              bowlingStats.wickets += Number(merged.wickets) || 0;
              bowlingStats.runsConceded += Number(merged.conceded) || 0;
              bowlingStats.maidens += Number(merged.maidens) || 0;
              bowlingStats.dotBalls += Number(merged.dots) || 0;
              bowlingStats.ballsBowled += balls;
              bowlingStats.economy = Number(merged.economyRate) || 0;
            }

            // ── Fielding ──
            if (merged.inningsFielded && Number(merged.inningsFielded) > 0) {
              fieldingStats.catches += Number(merged.caught) || 0;
              fieldingStats.caughtFielder += Number(merged.caughtFielder) || 0;
              fieldingStats.caughtKeeper += Number(merged.caughtKeeper) || 0;
              fieldingStats.stumpings += Number(merged.stumped) || 0;
            }
          }

          // ── Run out fielding credit (check ALL players' outDetails for this fielder) ──
          // This is done in a second pass below

          // If player didn't bat, mark as DNB
          if (dnb) {
            battingStats = {
              runs: 0, ballsFaced: 0, fours: 0, sixes: 0,
              strikeRate: 0, dismissed: false, dnb: true
            };
            dismissalString = 'dnb';
          }

          playerStats.push({
            espnName,
            espnBattingName,
            espnId,
            team: teamName,
            teamCode,
            batting: battingStats,
            bowling: bowlingStats,
            fielding: fieldingStats,
            dismissalString
          });
        }
      }

      // ── Helper: find or create a playerStats entry for a fielder ──
      // Sub fielders (e.g. impact player subs) may not be in the roster,
      // so we create an entry on the fly if needed.
      function getOrCreateFielder(athlete, isSub) {
        const id = String(athlete?.id || '');
        if (!id) return null;
        let entry = playerStats.find(ps => ps.espnId === id);
        if (!entry) {
          // Sub fielder not in roster — create a fielding-only entry
          entry = {
            espnName: athlete.displayName || '',
            espnId: id,
            team: '', // team unknown for subs not in roster
            teamCode: '',
            batting: { runs: 0, ballsFaced: 0, fours: 0, sixes: 0, strikeRate: 0, dismissed: false, dnb: true },
            bowling: null,
            fielding: { catches: 0, caughtFielder: 0, caughtKeeper: 0, runOuts: 0, stumpings: 0, isSubFielder: true },
            dismissalString: 'dnb'
          };
          playerStats.push(entry);
        }
        if (isSub) entry.fielding.isSubFielder = true;
        return entry;
      }

      // ── Second pass: run out, stumping, c&b, sub fielder credit ──
      // Walk every player's outDetails to find fielder credits
      for (const roster of (data.rosters || [])) {
        for (const p of (roster.roster || [])) {
          for (const ls of (p.linescores || [])) {
            const outDetails = extractOutDetails(ls);
            if (!outDetails) continue;

            const card = outDetails.dismissalCard || '';
            const fielders = outDetails.fielders || [];
            const shortText = outDetails.shortText || '';

            // Run out — credit ALL fielders involved
            if (card === 'run out') {
              for (const f of fielders) {
                const entry = getOrCreateFielder(f.athlete, f.isSubstitute === 1);
                if (entry) entry.fielding.runOuts += 1;
              }
            }

            // Stumping — credit the keeper
            if (card === 'st' || shortText.match(/^st\s/i)) {
              for (const f of fielders) {
                const entry = getOrCreateFielder(f.athlete, f.isSubstitute === 1);
                if (entry) entry.fielding.stumpings += 1;
              }
            }

            // Catch by sub fielder — ESPN doesn't count these in the roster stats,
            // so we must add the catch credit from outDetails
            if (card === 'c' || shortText.match(/^c\s/i)) {
              for (const f of fielders) {
                if (f.isSubstitute === 1) {
                  const entry = getOrCreateFielder(f.athlete, true);
                  if (entry) {
                    entry.fielding.catches += 1;
                    entry.fielding.caughtFielder += 1;
                  }
                }
              }
            }
          }
        }
      }
    } catch (err) {
      console.error('Error extracting player stats:', err.message);
    }

    const scorecardData = {
      matchId,
      matchNumber,
      team1: team1Name,
      team2: team2Name,
      team1Code,
      team2Code,
      team1Score,
      team2Score,
      venue,
      matchDate,
      result,
      motm,
      impactPlayerSubs,
      playerStats
    };

    console.log(`Scorecard fetched: ${team1Name} (${team1Code}) vs ${team2Name} (${team2Code})`);
    console.log(`  Result: ${result}`);
    console.log(`  MOTM: ${motm.playerName || 'N/A'}`);
    console.log(`  Impact subs: ${impactPlayerSubs.length}`);
    console.log(`  Players parsed: ${playerStats.length}`);

    return scorecardData;
  } catch (err) {
    console.error(`Error fetching scorecard for match ${matchId}:`, err.message);
    return {
      matchId,
      matchNumber: null,
      team1: '', team2: '', team1Code: '', team2Code: '',
      team1Score: '', team2Score: '',
      venue: '', matchDate: '', result: '',
      motm: { playerName: '', espnId: '' },
      impactPlayerSubs: [],
      playerStats: []
    };
  }
}

module.exports = { fetchCompletedMatchIds, scrapeScorecard };
