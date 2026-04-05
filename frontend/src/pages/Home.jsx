import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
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

function cleanResult(result) {
  if (!result) return '';
  return result.replace(/\s*\(\d+b rem\)/gi, '').trim();
}

function formatMatchDate(match) {
  if (!match.matchDate) return '';
  const d = new Date(match.matchDate);
  const month = d.toLocaleString('en-US', { month: 'short' });
  const day = d.getDate();
  return `${month} ${day}`;
}

function Home() {
  const { leaderboard, matches, loading, error } = useData();
  const navigate = useNavigate();
  const [teamPlayers, setTeamPlayers] = useState({});
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const recentMatches = [...(matches || [])]
    .sort((a, b) => (b.matchNumber || 0) - (a.matchNumber || 0));

  useEffect(() => {
    if (!leaderboard) return;
    const fetchPlayers = async () => {
      const map = {};
      await Promise.all(
        leaderboard.map(async (team) => {
          try {
            const data = await apiFetch(`/api/teams/${team.teamId}`);
            map[team.teamId] = (data.players || []).slice(0, 5).map((p) => ({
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
    fetchPlayers();
  }, [leaderboard]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      const scrollFraction = el.scrollLeft / maxScroll;
      const index = Math.round(scrollFraction * (recentMatches.length - 1));
      setActiveIndex(index);
    };
    el.addEventListener('scroll', handleScroll);
    return () => el.removeEventListener('scroll', handleScroll);
  }, [recentMatches]);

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

  const matchCount = matches?.length || 0;
  const teamCount = leaderboard?.length || 0;
  const matchesLeft = 74 - matchCount;

  return (
    <div className="bg-ipl-navy min-h-screen">
      <div className="px-4 md:px-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="pt-20 flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-4 border-b border-ipl-border">
          <div>
            <h1 className="text-3xl font-bold text-white">Season Leaderboard</h1>
            <p className="text-sm text-gray-400 mt-1">
              IPL 2026 · {matchCount} matches played · Updated 1 hour ago
            </p>
          </div>
          <div className="flex gap-6">
            <StatPill value={teamCount} label="Teams" />
            <StatPill value={matchCount} label="Matches" />
            <StatPill value={matchesLeft} label="Left" />
          </div>
        </div>

        {/* Recent matches */}
        <div className="mt-6">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Recent Matches</p>
          <div ref={scrollRef} className="flex overflow-x-auto gap-3 pb-2 [&::-webkit-scrollbar]:hidden">
            {recentMatches.map((m) => (
              <div
                key={m.espnMatchId}
                className="w-44 flex-shrink-0 bg-ipl-card border border-ipl-border rounded-lg p-3 cursor-pointer hover:border-ipl-gold transition"
                onClick={() => navigate(`/matches/${m.espnMatchId}`)}
              >
                <p className="text-white font-semibold text-sm text-center">
                  {m.team1Code} vs {m.team2Code}
                </p>
                <p className="text-xs text-gray-400 text-center mt-1">
                  {formatMatchDate(m)}
                </p>
                <p className="text-xs text-ipl-gold text-center mt-1 truncate">
                  {(() => { const r = cleanResult(m.result); return r.length > 25 ? r.slice(0, 25) + '...' : r; })()}
                </p>
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-1.5 mt-3">
            {recentMatches.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  const el = scrollRef.current;
                  if (!el) return;
                  const maxScroll = el.scrollWidth - el.clientWidth;
                  const targetScroll = (i / (recentMatches.length - 1)) * maxScroll;
                  el.scrollTo({ left: targetScroll, behavior: 'smooth' });
                  setActiveIndex(i);
                }}
                className={`rounded-full transition-all duration-300 ${
                  i === activeIndex
                    ? 'bg-ipl-gold w-4 h-2'
                    : 'bg-gray-600 w-2 h-2'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Standings */}
        <div className="mt-8 pb-8">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-6">Standings</p>
          <TeamStandings
            teams={(leaderboard || []).map(team => ({
              ...team,
              jerseyColor: getJerseyColor(team.teamName),
              players: teamPlayers[team.teamId] || [],
            }))}
            onTeamClick={(teamId) => navigate(`/teams/${teamId}`)}
            context="season"
          />
        </div>
      </div>
    </div>
  );
}

function StatPill({ value, label }) {
  return (
    <div className="text-center">
      <p className="text-ipl-gold font-bold text-xl">{value}</p>
      <p className="text-gray-400 text-sm">{label}</p>
    </div>
  );
}

export default Home;
