import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { apiFetch } from '../hooks/useApi';
import Jersey from '../components/Jersey';
import PlayerAvatar from '../components/PlayerAvatar';

const JERSEY_COLORS = {
  'The Untouchables': '#e63946',
  'ROYAL DRAGON WARRIORS': '#2196f3',
  'Vinukonda Kings': '#9c27b0',
  "Sizzler's 13": '#ff9800',
  'Deccan Chargers': '#00bcd4',
  'Powerplay Assassins': '#4caf50',
  'Decimators': '#f44336',
  'Rock Stars': '#e91e63',
  'LIGHT EDITORS': '#3f51b5',
  'Hyderabad Super Giants': '#ff5722',
  'Rising Rhinos': '#607d8b',
  'Phoenix Rising': '#ffc107',
  'Sunrisers keus': '#ff6f00',
  'The Nawabs': '#1b5e20',
};

function getJerseyColor(teamName) {
  for (const [key, color] of Object.entries(JERSEY_COLORS)) {
    if (teamName.includes(key)) return color;
  }
  return '#1a9fe0';
}

const IPL_TEAM_COLORS = {
  CSK: '#f5a623', MI: '#005da0', RCB: '#c8102e', KKR: '#3a225d',
  SRH: '#f7612c', DC: '#0078bc', RR: '#254aa5', PBKS: '#aa4545',
  GT: '#1c1c1c', LSG: '#a4c639',
};

function TeamDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: team, loading, error } = useApi(`/api/teams/${id}`);
  const [activeTab, setActiveTab] = useState('roster');
  const [expandedPlayer, setExpandedPlayer] = useState(null);
  const [expandedMatch, setExpandedMatch] = useState(null);
  const [allMatches, setAllMatches] = useState([]);

  useEffect(() => {
    apiFetch('/api/matches')
      .then(data => setAllMatches(data || []))
      .catch(() => setAllMatches([]));
  }, []);

  if (loading) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-ipl-gold text-xl">Loading...</p>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-red-400">{error || 'Team not found'}</p>
      </div>
    );
  }

  const players = team.players || [];
  const totalSpent = players.reduce((sum, p) => sum + (p.boughtAt || 0), 0);
  const lastMatchPoints = team.lastMatchPoints || 0;

  const allMatchIds = new Set();
  players.forEach(p => {
    (p.perMatchPoints || []).forEach(m => allMatchIds.add(m.espnMatchId));
  });
  const matchesPlayed = allMatchIds.size;
  const avgPerMatch = matchesPlayed > 0 ? Math.round(team.seasonTotal / matchesPlayed) : 0;

  // Collect unique matches for Match Log tab
  const matchMap = {};
  for (const p of players) {
    for (const m of (p.perMatchPoints || [])) {
      if (!matchMap[m.espnMatchId]) {
        matchMap[m.espnMatchId] = {
          espnMatchId: m.espnMatchId,
          matchNumber: m.matchNumber,
          team1: m.team1,
          team2: m.team2,
          matchDate: m.matchDate,
          totalPts: 0,
        };
      }
      matchMap[m.espnMatchId].totalPts += m.points || 0;
    }
  }
  const matchLog = Object.values(matchMap).sort(
    (a, b) => (a.matchNumber || 0) - (b.matchNumber || 0)
  );

  return (
    <div className="bg-ipl-navy min-h-screen">
      {/* Back nav */}
      <div className="pt-16 bg-ipl-navy border-b border-ipl-border">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-3">
          <button
            onClick={() => navigate('/teams')}
            className="flex items-center gap-2 text-gray-400 text-sm hover:text-white transition"
          >
            ← All Teams
          </button>
        </div>
      </div>

      {/* Hero */}
      <div className="bg-ipl-card border-b border-ipl-border">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
          <div className="flex items-center gap-4">
            <Jersey color={getJerseyColor(team.teamName)} size="lg" />
            <div>
              <h1 className="text-2xl font-bold text-white">{team.teamName}</h1>
              <p className="text-gray-400 text-sm mt-1">
                {team.ownerName} · Total spent: ₹{totalSpent.toFixed(1)}Cr
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-8">
        {/* Stat boxes */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox
            value={team.seasonTotal.toLocaleString()}
            label="season pts"
            valueClass="text-ipl-gold font-bold text-2xl"
          />
          <StatBox
            value={`${lastMatchPoints > 0 ? '+' : ''}${lastMatchPoints}`}
            label="last match"
            valueClass={`font-bold text-2xl ${lastMatchPoints >= 0 ? 'text-green-400' : 'text-red-400'}`}
          />
          <StatBox
            value={avgPerMatch}
            label="avg per match"
            valueClass="text-white font-bold text-2xl"
          />
          <StatBox
            value={players.length}
            label="players"
            valueClass="text-white font-bold text-2xl"
          />
        </div>

        {/* Tabs */}
        <div className="mt-6 border-b border-ipl-border">
          <button
            onClick={() => setActiveTab('roster')}
            className={`px-4 py-2 text-sm mr-4 ${
              activeTab === 'roster'
                ? 'text-ipl-gold border-b-2 border-ipl-gold font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Roster
          </button>
          <button
            onClick={() => setActiveTab('matchlog')}
            className={`px-4 py-2 text-sm mr-4 ${
              activeTab === 'matchlog'
                ? 'text-ipl-gold border-b-2 border-ipl-gold font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Match Log
          </button>
        </div>

        {/* Tab content */}
        {activeTab === 'roster' && (
          <div className="pb-8">
            <p className="text-xs text-gray-400 uppercase tracking-wider mt-6 mb-4">
              Players — sorted by total points
            </p>
            {players.map((player) => {
              const isExpanded = expandedPlayer === player.playerId;
              const teamColor = IPL_TEAM_COLORS[player.teamCode] || '#666';

              return (
                <div
                  key={player.playerId}
                  className="bg-ipl-card border border-ipl-border rounded-xl mb-3 cursor-pointer hover:border-ipl-gold transition"
                  onClick={() =>
                    setExpandedPlayer((prev) =>
                      prev === player.playerId ? null : player.playerId
                    )
                  }
                >
                  {/* Card header */}
                  <div className="flex items-center p-4">
                    <PlayerAvatar
                      player={{ _id: player.playerId, name: player.name, imageUrl: player.imageUrl }}
                      size="md"
                    />
                    <div className="flex-1 ml-3 min-w-0">
                      <p className="text-white font-semibold text-base">{player.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-gray-400 text-sm">{player.role}</span>
                        <span
                          className="text-white text-xs font-bold px-2 py-0.5 rounded"
                          style={{ backgroundColor: teamColor + '99' }}
                        >
                          {player.teamCode}
                        </span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-ipl-gold font-bold text-xl">
                        {player.seasonTotal > 0 ? '+' : ''}{player.seasonTotal}
                      </p>
                      <p className="text-xs text-gray-400">total pts</p>
                      <p className="text-xs text-gray-500 mt-1">Bought ₹{player.boughtAt}Cr</p>
                    </div>
                  </div>

                  {/* Expanded breakdown */}
                  {isExpanded && (
                    <div
                      className="border-t border-ipl-border px-4 pb-4 pt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">
                        Per Match Breakdown
                      </p>
                      {(!player.perMatchPoints || player.perMatchPoints.length === 0) ? (
                        <p className="text-gray-500 text-sm text-center py-4">
                          No matches played yet
                        </p>
                      ) : (
                        <>
                          {player.perMatchPoints.map((m) => {
                            const ptsColor = m.points > 0 ? 'text-green-400' : m.points < 0 ? 'text-red-400' : 'text-gray-500';
                            return (
                              <div
                                key={m.espnMatchId}
                                className="flex items-center justify-between py-2 border-b border-ipl-border last:border-0"
                              >
                                <div className="flex items-center">
                                  <span className="text-gray-400 text-xs w-8">M{m.matchNumber}</span>
                                  <span className="text-white text-sm font-medium ml-2">
                                    {m.team1?.split(' ').pop()} vs {m.team2?.split(' ').pop()}
                                  </span>
                                </div>
                                <span className={`font-semibold ${ptsColor}`}>
                                  {m.points > 0 ? '+' : ''}{m.points}
                                </span>
                              </div>
                            );
                          })}
                          <div className="flex justify-between mt-3 pt-3 border-t border-ipl-border">
                            <span className="text-white font-semibold">Season Total</span>
                            <span className="text-ipl-gold font-bold text-lg">
                              +{player.seasonTotal}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'matchlog' && (
          <div className="pb-8 mt-6">
            {allMatches.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">No matches played yet</p>
            ) : (
              [...allMatches].sort((a, b) => (a.matchNumber || 0) - (b.matchNumber || 0)).map((m) => {
                const isExpanded = expandedMatch === m.espnMatchId;
                const matchPlayers = players
                  .filter(p => (p.perMatchPoints || []).some(mp => mp.espnMatchId === m.espnMatchId))
                  .map(p => {
                    const mp = p.perMatchPoints.find(mp => mp.espnMatchId === m.espnMatchId);
                    return { ...p, matchPts: mp?.points || 0 };
                  })
                  .sort((a, b) => b.matchPts - a.matchPts);
                const teamMatchPts = matchPlayers.reduce((sum, p) => sum + p.matchPts, 0);
                const ptsColor = teamMatchPts > 0 ? 'text-green-400' : teamMatchPts < 0 ? 'text-red-400' : 'text-gray-500';

                return (
                  <div key={m.espnMatchId} className="mb-1">
                    <div
                      className="flex items-center justify-between py-3 px-2 border-b border-ipl-border cursor-pointer hover:bg-ipl-elevated transition rounded"
                      onClick={() => setExpandedMatch(prev => prev === m.espnMatchId ? null : m.espnMatchId)}
                    >
                      <div>
                        <p className="text-gray-400 text-xs">Match {m.matchNumber}</p>
                        <p className="text-white text-sm font-medium">{m.team1} vs {m.team2}</p>
                        <p className="text-gray-500 text-xs">
                          {m.matchDate ? new Date(m.matchDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className={`font-bold text-xl ${ptsColor}`}>
                            {teamMatchPts > 0 ? '+' : ''}{teamMatchPts}
                          </p>
                          <p className="text-xs text-gray-400">team pts</p>
                        </div>
                        <span className={`text-gray-500 text-xs transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>▼</span>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="bg-ipl-elevated rounded-b-xl px-4 pb-4 pt-3 mb-1">
                        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Player Contributions</p>
                        {matchPlayers.length === 0 ? (
                          <p className="text-gray-500 text-sm text-center py-4">No players from this team contributed in this match</p>
                        ) : (
                          <>
                            {matchPlayers.map(p => {
                              const mpColor = p.matchPts > 0 ? 'text-green-400' : p.matchPts < 0 ? 'text-red-400' : 'text-gray-500';
                              return (
                                <div key={p.playerId} className="flex items-center justify-between py-2 border-b border-ipl-border last:border-0">
                                  <div className="flex items-center gap-2">
                                    <PlayerAvatar player={{ _id: p.playerId, name: p.name, imageUrl: p.imageUrl }} size="sm" />
                                    <div>
                                      <p className="text-white text-sm font-medium">{p.name}</p>
                                      <p className="text-gray-400 text-xs">{p.role} · {p.teamCode}</p>
                                    </div>
                                  </div>
                                  <span className={`font-semibold ${mpColor}`}>{p.matchPts > 0 ? '+' : ''}{p.matchPts}</span>
                                </div>
                              );
                            })}
                            <div className="flex justify-between mt-3 pt-3 border-t border-ipl-border">
                              <span className="text-gray-400 text-sm">Team total</span>
                              <span className="text-ipl-gold font-bold">{teamMatchPts > 0 ? '+' : ''}{teamMatchPts}</span>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StatBox({ value, label, valueClass }) {
  return (
    <div className="bg-ipl-elevated rounded-xl p-4">
      <p className={valueClass}>{value}</p>
      <p className="text-xs text-gray-400 mt-1">{label}</p>
    </div>
  );
}

export default TeamDetail;
