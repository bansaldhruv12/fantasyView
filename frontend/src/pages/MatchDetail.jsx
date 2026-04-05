import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { apiFetch } from '../hooks/useApi';
import Jersey from '../components/Jersey';
import PlayerAvatar from '../components/PlayerAvatar';
import TeamStandings from '../components/TeamStandings';

const IPL_COLORS = {
  CSK: '#f5a623', MI: '#005da0', RCB: '#c8102e', KKR: '#3a225d',
  SRH: '#f7612c', DC: '#0078bc', RR: '#254aa5', PBKS: '#aa4545',
  GT: '#1c1c1c', LSG: '#a4c639',
};

const JERSEY_COLORS = {
  'The Untouchables': '#e63946', 'Vinukonda Kings': '#9c27b0',
  "Sizzler's 13": '#ff9800', 'Deccan Chargers': '#00bcd4',
  'Powerplay Assassins': '#4caf50', 'Decimators': '#f44336',
  'Rock Stars': '#e91e63', 'LIGHT EDITORS': '#3f51b5',
  'Hyderabad Super Giants': '#ff5722', 'Rising Rhinos': '#607d8b',
  'Phoenix Rising': '#ffc107', 'Sunrisers keus': '#ff6f00',
  'The Nawabs': '#1b5e20',
};

function getJerseyColor(name) {
  for (const [k, v] of Object.entries(JERSEY_COLORS)) {
    if (name?.includes(k)) return v;
  }
  return '#2196f3';
}

function cleanResult(result) {
  if (!result) return '';
  return result.replace(/\s*\(\d+b rem\)/gi, '').trim();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function MatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error } = useApi(`/api/matches/${id}`);
  const [activeTab, setActiveTab] = useState('scorecard');
  const [expandedPlayer, setExpandedPlayer] = useState(null);
  const [playerOwnerMap, setPlayerOwnerMap] = useState({});
  const [expandedFantasyTeam, setExpandedFantasyTeam] = useState(null);
  const [fantasyTeamPlayers, setFantasyTeamPlayers] = useState({});
  const [allMatches, setAllMatches] = useState([]);

  const fantasyTeamsData = data?.fantasyTeamsData || [];

  useEffect(() => {
    apiFetch('/api/matches')
      .then(d => setAllMatches(d || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!fantasyTeamsData.length) return;
    const fetchRosters = async () => {
      const map = {};
      await Promise.all(
        fantasyTeamsData.map(async (ft) => {
          try {
            const teamData = await apiFetch(`/api/teams/${ft.teamId}`);
            (teamData.players || []).forEach(p => {
              if (p.playerId) {
                map[p.playerId] = {
                  teamName: ft.teamName,
                  ownerName: ft.ownerName || '',
                  jerseyColor: getJerseyColor(ft.teamName)
                };
              }
            });
          } catch(e) {
            console.error('Failed to fetch team roster:', ft.teamName, e);
          }
        })
      );
      console.log('playerOwnerMap built:', Object.keys(map).length, 'entries');
      console.log('sample entry:', Object.entries(map)[0]);
      setPlayerOwnerMap(map);
    };
    fetchRosters();
  }, [data]);

  async function handleFantasyTeamClick(teamId) {
    if (expandedFantasyTeam === teamId) {
      setExpandedFantasyTeam(null);
      return;
    }
    setExpandedFantasyTeam(teamId);
    if (fantasyTeamPlayers[teamId]) return;
    try {
      const teamData = await apiFetch(`/api/teams/${teamId}`);
      const matchPlayers = (teamData.players || [])
        .filter(p => p.perMatchPoints?.some(m => m.espnMatchId === id))
        .map(p => ({
          ...p,
          matchPoints: p.perMatchPoints?.find(m => m.espnMatchId === id)?.points || 0,
        }))
        .sort((a, b) => b.matchPoints - a.matchPoints);
      setFantasyTeamPlayers(prev => ({ ...prev, [teamId]: matchPlayers }));
    } catch (e) {
      console.error('Failed to fetch team players:', e);
    }
  }

  if (loading) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-ipl-gold text-xl">Loading...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-red-400">{error || 'Match not found'}</p>
      </div>
    );
  }

  const match = data.match;
  const scorecardData = data.scorecardData || [];

  const winner = (() => {
    if (!match.result) return null;
    if (match.result.includes(match.team1Code) || match.result.toLowerCase().includes(match.team1?.toLowerCase()?.split(' ')[0])) return match.team1Code;
    return match.team2Code;
  })();

  const color1 = IPL_COLORS[match.team1Code] || '#666';
  const color2 = IPL_COLORS[match.team2Code] || '#666';

  return (
    <div className="bg-ipl-navy min-h-screen">
      {/* Back nav */}
      <div className="pt-16 bg-ipl-navy border-b border-ipl-border">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-3">
          <button onClick={() => navigate('/matches')} className="text-gray-400 text-sm hover:text-white transition">
            ← Matches
          </button>
        </div>
      </div>

      {/* Prev/Next nav */}
      {(() => {
        const sortedMatches = [...allMatches].sort((a, b) => (a.matchNumber || 0) - (b.matchNumber || 0));
        const currentIndex = sortedMatches.findIndex(m => m.espnMatchId === id);
        const prevMatch = currentIndex > 0 ? sortedMatches[currentIndex - 1] : null;
        const nextMatch = currentIndex < sortedMatches.length - 1 ? sortedMatches[currentIndex + 1] : null;
        return (
          <div className="max-w-6xl mx-auto px-4 md:px-8 py-2 flex items-center justify-between border-b border-ipl-border bg-ipl-navy">
            {prevMatch ? (
              <button onClick={() => navigate(`/matches/${prevMatch.espnMatchId}`)} className="flex items-center gap-2 text-gray-400 hover:text-white transition text-sm">
                <span>←</span>
                <span className="hidden sm:inline">Match {prevMatch.matchNumber}: {prevMatch.team1Code} vs {prevMatch.team2Code}</span>
                <span className="sm:hidden">Prev</span>
              </button>
            ) : <div />}
            <span className="text-gray-500 text-xs">Match {match?.matchNumber} of {allMatches.length}</span>
            {nextMatch ? (
              <button onClick={() => navigate(`/matches/${nextMatch.espnMatchId}`)} className="flex items-center gap-2 text-gray-400 hover:text-white transition text-sm">
                <span className="hidden sm:inline">Match {nextMatch.matchNumber}: {nextMatch.team1Code} vs {nextMatch.team2Code}</span>
                <span className="sm:hidden">Next</span>
                <span>→</span>
              </button>
            ) : <div />}
          </div>
        );
      })()}

      {/* Match header */}
      <div className="bg-ipl-card border-b border-ipl-border">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
          <p className="text-xs text-gray-400 mb-4 text-center">
            Match {match.matchNumber} · {match.venue} · {formatDate(match.matchDate)}
          </p>

          {/* Scores */}
          <div className="flex items-center justify-between">
            <MatchTeam code={match.team1Code} team={match.team1} isWinner={winner === match.team1Code} color={color1} score={match.team1Score} overs={match.team1Overs} />
            <span className="text-gray-500 mx-4">VS</span>
            <MatchTeam code={match.team2Code} team={match.team2} isWinner={winner === match.team2Code} color={color2} score={match.team2Score} overs={match.team2Overs} />
          </div>

          {/* Result */}
          <div className="mt-4 py-2 px-4 rounded-lg text-center bg-green-900/30 border border-green-800">
            <p className="text-green-400 font-medium">{cleanResult(match.result)}</p>
          </div>

          {/* MOTM */}
          {match.motmPlayerName && (
            <div className="mt-4 flex items-center gap-3 bg-ipl-elevated rounded-xl px-4 py-3">
              <PlayerAvatar player={{ name: match.motmPlayerName, _id: match.motmPlayerId }} size="sm" />
              <div>
                <p className="text-ipl-gold text-xs font-medium">Man of the Match</p>
                <p className="text-white font-semibold">{match.motmPlayerName}</p>
              </div>
              <span className="text-ipl-gold text-sm font-bold ml-auto">+25 bonus pts</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-ipl-border max-w-6xl mx-auto px-4 md:px-8 mt-4">
        <button
          onClick={() => setActiveTab('scorecard')}
          className={`px-4 py-2 text-sm mr-4 ${activeTab === 'scorecard' ? 'text-ipl-gold border-b-2 border-ipl-gold font-semibold' : 'text-gray-400 hover:text-white'}`}
        >
          Scorecard & Points
        </button>
        <button
          onClick={() => setActiveTab('fantasy')}
          className={`px-4 py-2 text-sm mr-4 ${activeTab === 'fantasy' ? 'text-ipl-gold border-b-2 border-ipl-gold font-semibold' : 'text-gray-400 hover:text-white'}`}
        >
          Fantasy Teams
        </button>
      </div>

      {/* Scorecard tab */}
      {activeTab === 'scorecard' && (
        <div className="max-w-6xl mx-auto px-4 md:px-8 pb-8">
          {scorecardData.map((team) => {
            const tc = IPL_COLORS[team.teamCode] || '#666';
            const sortedPlayers = [...(team.players || [])].sort((a, b) => (b.breakdown?.total || 0) - (a.breakdown?.total || 0));

            return (
              <div key={team.teamCode}>
                {/* Team header */}
                <div className="flex items-center gap-3 mt-6 mb-3">
                  <TeamLogoCircle code={team.teamCode} size={10} />
                  <span className="text-white font-semibold">
                    {match.team1Code === team.teamCode ? match.team1 : match.team2}
                  </span>
                </div>

                {/* Player cards */}
                {sortedPlayers.map((player, playerIndex) => {
                  const playerKey = `${team.teamCode}-${playerIndex}`;
                  const bd = player.breakdown || {};
                  const bat = player.batting || {};
                  const bowl = player.bowling || {};
                  const field = player.fielding || {};
                  const isExpanded = expandedPlayer === playerKey;
                  const total = bd.total || 0;

                  return (
                    <div
                      key={playerKey}
                      className="bg-ipl-card border border-ipl-border rounded-xl mb-2 cursor-pointer hover:border-ipl-gold transition"
                      onClick={() => setExpandedPlayer(prev => prev === playerKey ? null : playerKey)}
                    >
                      {/* Card header */}
                      <div className="flex items-center p-3 gap-3">
                        <PlayerAvatar player={{ _id: player._id, name: player.name, imageUrl: player.imageUrl }} size="md" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-white font-semibold text-sm">{player.name}</span>
                            {player.bonus?.motm && <span>⭐</span>}
                            {field.isSubFielder && (
                              <span className="bg-purple-900 text-purple-300 text-xs px-1.5 py-0.5 rounded">sub</span>
                            )}
                          </div>
                          <p className="text-gray-400 text-xs mt-0.5">{player.role} · {player.teamCode}</p>
                          {playerOwnerMap[player._id] && (
                            <span className="text-gray-400 text-xs truncate mt-1 block">
                              {playerOwnerMap[player._id].teamName}
                              {playerOwnerMap[player._id].ownerName &&
                                <span className="text-gray-500"> · {playerOwnerMap[player._id].ownerName}</span>
                              }
                            </span>
                          )}
                          <div className="flex flex-wrap gap-1 mt-1">
                            {bd.battingTotal !== 0 && (
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${bd.battingTotal > 0 ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                                {bd.battingTotal > 0 ? '+' : ''}{bd.battingTotal} bat
                              </span>
                            )}
                            {bd.bowlingTotal !== 0 && (
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-900 text-blue-300">
                                {bd.bowlingTotal > 0 ? '+' : ''}{bd.bowlingTotal} bowl
                              </span>
                            )}
                            {bd.fieldingTotal !== 0 && (
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-900 text-purple-300">
                                +{bd.fieldingTotal} field
                              </span>
                            )}
                            {bd.motmPts > 0 && (
                              <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-ipl-gold text-black">
                                +25 MOTM
                              </span>
                            )}
                            {field.isSubFielder && !bd.fieldingTotal && (
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-700 text-gray-300">
                                sub fielder
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className={`font-bold text-lg ${total >= 0 ? 'text-ipl-gold' : 'text-red-400'}`}>
                            {total > 0 ? '+' : ''}{total}
                          </p>
                          <p className="text-gray-500 text-xs mt-0.5">tap for detail</p>
                        </div>
                      </div>

                      {/* Expanded breakdown */}
                      {isExpanded && (
                        <div className="border-t border-ipl-border px-3 pb-3 pt-2" onClick={e => e.stopPropagation()}>
                          {bd.battingTotal !== 0 && (
                            <div className="mb-2">
                              <p className="text-xs text-gray-500 uppercase mb-1">Batting</p>
                              {bat.runs > 0 && <BreakdownLine label={`${bat.runs} runs × 1`} value={bd.runPts} />}
                              {bat.fours > 0 && <BreakdownLine label={`${bat.fours} fours × 2`} value={bd.boundaryPts} />}
                              {bat.sixes > 0 && <BreakdownLine label={`${bat.sixes} sixes × 3`} value={bd.sixPts} />}
                              {bd.milestonePts !== 0 && <BreakdownLine label="Milestone bonus" value={bd.milestonePts} />}
                              {bd.srBonus !== 0 && <BreakdownLine label="SR bonus" value={bd.srBonus} />}
                              {bd.duckPenalty !== 0 && <BreakdownLine label="Duck penalty" value={bd.duckPenalty} />}
                              <div className="flex justify-between text-sm text-white font-medium mt-1">
                                <span>Batting total</span>
                                <span>{bd.battingTotal > 0 ? '+' : ''}{bd.battingTotal}</span>
                              </div>
                            </div>
                          )}
                          {bd.bowlingTotal !== 0 && (
                            <div className="mb-2 mt-2">
                              <p className="text-xs text-gray-500 uppercase mb-1">Bowling</p>
                              {bd.wicketPts > 0 && <BreakdownLine label={`${bowl.wickets} wickets × 25`} value={bd.wicketPts} />}
                              {bd.maidenPts > 0 && <BreakdownLine label={`${bowl.maidens} maidens × 15`} value={bd.maidenPts} />}
                              {bd.economyBonus !== 0 && <BreakdownLine label="Economy bonus" value={bd.economyBonus} />}
                              {bd.dotBallPts > 0 && <BreakdownLine label={`${bowl.dotBalls} dot balls`} value={bd.dotBallPts} />}
                              {bd.wicketHaulBonus > 0 && <BreakdownLine label="Wicket haul bonus" value={bd.wicketHaulBonus} />}
                              <div className="flex justify-between text-sm text-white font-medium mt-1">
                                <span>Bowling total</span>
                                <span>{bd.bowlingTotal > 0 ? '+' : ''}{bd.bowlingTotal}</span>
                              </div>
                            </div>
                          )}
                          {bd.fieldingTotal !== 0 && (
                            <div className="mb-2 mt-2">
                              <p className="text-xs text-gray-500 uppercase mb-1">Fielding</p>
                              {bd.catchPts > 0 && <BreakdownLine label={`${field.catches} catches × 15`} value={bd.catchPts} />}
                              {bd.runOutPts > 0 && <BreakdownLine label={`${field.runOuts} run outs × 10`} value={bd.runOutPts} />}
                              {bd.stumpingPts > 0 && <BreakdownLine label={`${field.stumpings} stumpings × 10`} value={bd.stumpingPts} />}
                              <div className="flex justify-between text-sm text-white font-medium mt-1">
                                <span>Fielding total</span>
                                <span>+{bd.fieldingTotal}</span>
                              </div>
                            </div>
                          )}
                          {bd.motmPts > 0 && (
                            <div className="mb-2 mt-2">
                              <p className="text-xs text-gray-500 uppercase mb-1">Bonus</p>
                              <BreakdownLine label="Man of the Match" value={25} />
                            </div>
                          )}
                          <div className="flex justify-between mt-2 pt-2 border-t border-ipl-border">
                            <span className="text-white font-semibold">Total</span>
                            <span className="text-ipl-gold font-bold text-lg">{total > 0 ? '+' : ''}{total}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Fantasy teams tab */}
      {activeTab === 'fantasy' && (() => {
        const sorted = [...fantasyTeamsData].sort((a, b) => b.matchPoints - a.matchPoints).map((t, i) => ({ ...t, rank: i + 1 }));
        const rank1 = sorted.find(t => t.rank === 1);
        const rank2 = sorted.find(t => t.rank === 2);
        const rank3 = sorted.find(t => t.rank === 3);
        const rest = sorted.filter(t => t.rank > 3);

        return (
          <div className="max-w-6xl mx-auto px-4 md:px-8 pb-8 mt-4">
            {/* Podium */}
            {rank1 && rank2 && rank3 && (
              <div className="flex flex-col sm:flex-row items-end justify-center gap-3 mb-6">
                <FantasyPodiumCard team={rank2} rank={2} expanded={expandedFantasyTeam === rank2.teamId}
                  players={fantasyTeamPlayers[rank2.teamId]} onClick={() => handleFantasyTeamClick(rank2.teamId)} />
                <FantasyPodiumCard team={rank1} rank={1} expanded={expandedFantasyTeam === rank1.teamId}
                  players={fantasyTeamPlayers[rank1.teamId]} onClick={() => handleFantasyTeamClick(rank1.teamId)} />
                <FantasyPodiumCard team={rank3} rank={3} expanded={expandedFantasyTeam === rank3.teamId}
                  players={fantasyTeamPlayers[rank3.teamId]} onClick={() => handleFantasyTeamClick(rank3.teamId)} />
              </div>
            )}

            {/* List rows 4-14 */}
            {rest.map(team => {
              const isExp = expandedFantasyTeam === team.teamId;
              const tp = fantasyTeamPlayers[team.teamId];
              return (
                <div key={team.teamId} className="mb-2">
                  <div
                    className="flex items-center px-3 py-3 border-b border-ipl-border cursor-pointer hover:bg-ipl-elevated transition rounded-lg"
                    onClick={() => handleFantasyTeamClick(team.teamId)}
                  >
                    <div className="w-8 text-gray-500 text-sm text-center">{team.rank}</div>
                    <div className="ml-2 flex-shrink-0"><Jersey color={getJerseyColor(team.teamName)} size="sm" /></div>
                    <div className="flex-1 ml-3 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{team.teamName}</p>
                      <p className="text-gray-400 text-xs">{team.ownerName}</p>
                    </div>
                    <div className="text-right">
                      <span className={`font-semibold ${team.matchPoints >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {team.matchPoints > 0 ? '+' : ''}{team.matchPoints}
                      </span>
                    </div>
                    <div className="text-right ml-4 hidden md:block">
                      <span className="text-gray-400 text-sm">{team.seasonTotal.toLocaleString()}</span>
                    </div>
                    <span className={`text-gray-500 text-xs ml-2 transition-transform duration-200 ${isExp ? 'rotate-180' : ''}`}>▼</span>
                  </div>
                  {isExp && (
                    <div className="bg-ipl-elevated rounded-b-xl px-4 pb-4 pt-3 mx-1 mb-2">
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Player Contributions</p>
                      <FantasyPlayerList players={tp} />
                      {tp && tp.length > 0 && (
                        <div className="flex justify-between pt-2 border-t border-ipl-border mt-2">
                          <span className="text-gray-400 text-sm">Team total</span>
                          <span className="text-ipl-gold font-bold">
                            {(() => { const s = tp.reduce((a, p) => a + p.matchPoints, 0); return (s > 0 ? '+' : '') + s; })()}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })()}
    </div>
  );
}

function FantasyPodiumCard({ team, rank, expanded, players, onClick }) {
  const borderColor = rank === 1 ? 'border-yellow-400' : rank === 2 ? 'border-gray-400' : 'border-orange-400';
  const rankColor = rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-gray-300' : 'text-orange-400';
  const extraClass = rank === 1 ? 'pt-6' : '';

  return (
    <div
      className={`bg-ipl-card border-2 ${borderColor} rounded-xl p-4 ${extraClass} w-full max-w-xs cursor-pointer hover:bg-ipl-elevated transition`}
      onClick={onClick}
    >
      <div className="text-center">
        <p className={`${rankColor} font-bold ${rank === 1 ? 'text-3xl' : 'text-2xl'}`}>{rank}</p>
        <div className="flex justify-center mt-2">
          <Jersey color={getJerseyColor(team.teamName)} size="md" />
        </div>
        <p className="text-white font-semibold text-sm text-center truncate mt-2">{team.teamName}</p>
        <p className="text-gray-400 text-xs text-center">{team.ownerName}</p>
        <p className="text-2xl font-bold text-white mt-2">+{team.matchPoints}</p>
        <p className="text-xs text-gray-400">pts this match</p>
        <p className="text-gray-400 text-xs mt-1">{team.seasonTotal.toLocaleString()} season</p>
      </div>
      {expanded && (
        <div className="border-t border-ipl-border mt-3 pt-3">
          <FantasyPlayerList players={players} />
          {players && players.length > 0 && (
            <div className="flex justify-between pt-2 border-t border-ipl-border mt-2">
              <span className="text-gray-400 text-xs">Team total</span>
              <span className="text-ipl-gold font-bold text-xs">
                {(() => { const s = players.reduce((a, p) => a + p.matchPoints, 0); return (s > 0 ? '+' : '') + s; })()}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FantasyPlayerList({ players }) {
  if (players === undefined) return <p className="text-gray-400 text-xs text-center">Loading...</p>;
  if (players.length === 0) return <p className="text-gray-500 text-xs text-center">No players contributed in this match</p>;
  return players.map(p => {
    const color = p.matchPoints > 0 ? 'text-green-400' : p.matchPoints < 0 ? 'text-red-400' : 'text-gray-500';
    return (
      <div key={p.playerId} className="flex items-center justify-between py-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <PlayerAvatar player={{ _id: p.playerId, name: p.name, imageUrl: p.imageUrl }} size="sm" />
          <span className="text-white text-xs font-medium truncate max-w-20">{p.name}</span>
        </div>
        <span className={`text-xs font-semibold flex-shrink-0 ${color}`}>
          {p.matchPoints > 0 ? '+' : ''}{p.matchPoints}
        </span>
      </div>
    );
  });
}

function MatchTeam({ code, team, isWinner, color, score, overs }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex-1 text-center">
      <div className="flex justify-center">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center border-2 mx-auto"
          style={{ backgroundColor: color + '33', borderColor: color }}
        >
          {imgError ? (
            <span className="font-bold text-sm" style={{ color }}>{code}</span>
          ) : (
            <img src={`/images/teams/${code}.webp`} alt={code} className="w-12 h-12 object-contain" onError={() => setImgError(true)} />
          )}
        </div>
      </div>
      <p className={`text-3xl font-bold mt-2 ${isWinner ? 'text-ipl-gold' : 'text-white'}`}>{score || code}</p>
      {overs && <p className="text-xs text-gray-400 mt-0.5">{overs} ov</p>}
      <p className="text-sm text-gray-400 mt-1">{team}</p>
    </div>
  );
}

function TeamLogoCircle({ code, size = 10 }) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_COLORS[code] || '#666';
  const px = `w-${size} h-${size}`;

  return (
    <div
      className={`${px} rounded-full flex items-center justify-center border flex-shrink-0`}
      style={{ backgroundColor: color + '33', borderColor: color }}
    >
      {imgError ? (
        <span className="font-bold text-xs" style={{ color }}>{code}</span>
      ) : (
        <img src={`/images/teams/${code}.webp`} alt={code} className="w-7 h-7 object-contain" onError={() => setImgError(true)} />
      )}
    </div>
  );
}

function BreakdownLine({ label, value }) {
  return (
    <div className="flex justify-between text-xs py-0.5">
      <span className="text-gray-400">{label}</span>
      <span className={value >= 0 ? 'text-green-400' : 'text-red-400'}>
        {value > 0 ? '+' : ''}{value}
      </span>
    </div>
  );
}

export default MatchDetail;
