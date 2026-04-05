import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { apiFetch } from '../hooks/useApi';
import TeamStandings from '../components/TeamStandings';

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

const SORT_OPTIONS = [
  { key: 'season', label: 'Season points' },
  { key: 'lastMatch', label: 'Last match' },
  { key: 'name', label: 'Team name' },
];

function AllTeams() {
  const { data: teams, loading, error } = useApi('/api/teams');
  const { data: matches } = useApi('/api/matches');
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState('season');
  const [teamPlayers, setTeamPlayers] = useState({});

  useEffect(() => {
    if (!teams) return;
    const fetchAll = async () => {
      const map = {};
      await Promise.all(
        teams.map(async (team) => {
          try {
            const data = await apiFetch(`/api/teams/${team.teamId}`);
            map[team.teamId] = (data.players || []).slice(0, 6).map((p) => ({
              _id: p.playerId,
              name: p.name,
              imageUrl: p.imageUrl,
            }));
          } catch {
            map[team.teamId] = [];
          }
        })
      );
      setTeamPlayers(map);
    };
    fetchAll();
  }, [teams]);

  if (loading) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-ipl-gold text-xl">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  const matchesPlayed = matches?.length || 0;
  const matchesLeft = 74 - matchesPlayed;

  // Rank is always based on seasonTotal desc
  const rankedTeams = [...(teams || [])].sort((a, b) => b.seasonTotal - a.seasonTotal);
  const rankMap = {};
  rankedTeams.forEach((t, i) => { rankMap[t.teamId] = i + 1; });

  // Sort for display
  const sortedTeams = [...(teams || [])].sort((a, b) => {
    if (sortBy === 'season') return b.seasonTotal - a.seasonTotal;
    if (sortBy === 'lastMatch') return b.lastMatchPoints - a.lastMatchPoints;
    return a.teamName.localeCompare(b.teamName);
  });

  return (
    <div className="bg-ipl-navy min-h-screen px-4 md:px-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="pt-20 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">All Teams</h1>
          <p className="text-sm text-gray-400 mt-1">
            IPL 2026 · {teams?.length || 0} fantasy teams · {matchesPlayed} matches played
          </p>
        </div>
        <div className="text-right">
          <p className="text-ipl-gold font-bold text-4xl">{matchesLeft}</p>
          <p className="text-gray-400 text-sm">matches left</p>
        </div>
      </div>

      {/* Sort buttons */}
      <div className="mt-6 flex items-center">
        <span className="text-sm text-gray-400 mr-3">Sort by</span>
        {SORT_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            onClick={() => setSortBy(opt.key)}
            className={`px-3 py-1.5 rounded-full text-sm mr-2 border transition ${
              sortBy === opt.key
                ? 'bg-ipl-card border-ipl-gold text-white'
                : 'bg-transparent border-ipl-border text-gray-400 hover:border-gray-500'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Standings */}
      <div className="mt-6 pb-8">
        <TeamStandings
          teams={sortedTeams.map(team => ({
            ...team,
            rank: rankMap[team.teamId],
            jerseyColor: getJerseyColor(team.teamName),
            players: teamPlayers[team.teamId] || [],
          }))}
          onTeamClick={(teamId) => navigate(`/teams/${teamId}`)}
          context="season"
        />
      </div>
    </div>
  );
}

export default AllTeams;
