import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { apiFetch } from '../hooks/useApi';
import Jersey from '../components/Jersey';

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

const TEAM_CODES = ['CSK', 'DC', 'GT', 'KKR', 'LSG', 'MI', 'PBKS', 'RR', 'RCB', 'SRH'];

function Matches() {
  const { data: matches, loading, error } = useApi('/api/matches');
  const navigate = useNavigate();
  const [filterTeam, setFilterTeam] = useState('All');
  const [matchFantasyData, setMatchFantasyData] = useState({});

  useEffect(() => {
    if (!matches || matches.length === 0) return;
    const fetchAll = async () => {
      const map = {};
      await Promise.all(
        matches.map(async (m) => {
          try {
            const data = await apiFetch(`/api/matches/${m.espnMatchId}`);
            map[m.espnMatchId] = (data.fantasyTeamsData || [])
              .sort((a, b) => b.matchPoints - a.matchPoints)
              .slice(0, 3);
          } catch {
            map[m.espnMatchId] = [];
          }
        })
      );
      setMatchFantasyData(map);
    };
    fetchAll();
  }, [matches]);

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

  const completed = matches?.length || 0;
  const remaining = 74 - completed;

  const filtered = [...(matches || [])]
    .filter(m => filterTeam === 'All' || m.team1Code === filterTeam || m.team2Code === filterTeam)
    .sort((a, b) => (b.matchNumber || 0) - (a.matchNumber || 0));

  return (
    <div className="bg-ipl-navy min-h-screen pt-20 px-4 md:px-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-white">Matches</h1>
          <p className="text-sm text-gray-400 mt-1">
            IPL 2026 · {completed} completed · {remaining} remaining
          </p>
        </div>
        <div className="flex gap-3">
          <div className="bg-ipl-card rounded-xl px-4 py-2 text-center">
            <p className="text-ipl-gold font-bold text-2xl">{completed}</p>
            <p className="text-gray-400 text-xs">completed</p>
          </div>
          <div className="bg-ipl-card rounded-xl px-4 py-2 text-center">
            <p className="text-white font-bold text-2xl">{remaining}</p>
            <p className="text-gray-400 text-xs">remaining</p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="mt-6">
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Filter by IPL Team</p>
        <div className="flex gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden">
          {TEAM_CODES.map((code) => (
            <TeamFilterBtn
              key={code}
              code={code}
              active={filterTeam === code}
              onClick={() => setFilterTeam(filterTeam === code ? 'All' : code)}
            />
          ))}
          <button
            onClick={() => setFilterTeam('All')}
            className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer transition text-sm font-bold ${
              filterTeam === 'All'
                ? 'bg-ipl-elevated text-ipl-gold border-2 border-white'
                : 'bg-ipl-elevated text-white border-2 border-transparent'
            }`}
          >
            All
          </button>
        </div>
      </div>

      {/* Match cards */}
      <div className="mt-8">
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-4">Completed Matches</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-8">
          {filtered.map((m) => {
            const isWinner1 = m.result?.includes(m.team1Code) || m.result?.toLowerCase().includes(m.team1?.toLowerCase()?.split(' ')[0]);
            const isWinner2 = !isWinner1 && m.result;
            const topTeams = matchFantasyData[m.espnMatchId] || [];

            return (
              <div
                key={m.espnMatchId}
                className="bg-ipl-card border border-ipl-border rounded-xl p-4 cursor-pointer hover:border-ipl-gold transition"
                onClick={() => navigate(`/matches/${m.espnMatchId}`)}
              >
                {/* Top row */}
                <div className="flex justify-between text-xs text-gray-400 mb-3">
                  <span>Match {m.matchNumber} · {formatDate(m.matchDate)}</span>
                  <span>{m.venue?.length > 30 ? m.venue.slice(0, 30) + '...' : m.venue}</span>
                </div>

                {/* Scores */}
                <div className="flex items-center justify-between">
                  <TeamScore code={m.team1Code} team={m.team1} isWinner={isWinner1} className="w-5/12" />
                  <span className="text-gray-500 text-sm font-medium w-2/12 text-center">VS</span>
                  <TeamScore code={m.team2Code} team={m.team2} isWinner={isWinner2} className="w-5/12" />
                </div>

                {/* Result */}
                <p className="mt-3 text-center text-green-400 text-sm font-medium">
                  {cleanResult(m.result)}
                </p>

                {/* MOTM */}
                {m.motmPlayerName && (
                  <div className="mt-3 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-ipl-gold/20 flex items-center justify-center text-ipl-gold text-xs font-bold flex-shrink-0">
                      {m.motmPlayerName.split(' ').map(w => w[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-ipl-gold text-xs font-medium">Player of the Match</p>
                      <p className="text-white text-sm font-semibold">{m.motmPlayerName}</p>
                    </div>
                  </div>
                )}

                {/* Top fantasy teams */}
                {topTeams.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Top Fantasy Teams</p>
                    <div className="flex flex-wrap">
                      {topTeams.map((ft) => (
                        <span
                          key={ft.teamId}
                          className="inline-flex items-center gap-1.5 mr-2 mb-1 bg-ipl-elevated rounded-full px-2 py-1 border border-ipl-border"
                        >
                          <Jersey color={getJerseyColor(ft.teamName)} size="sm" />
                          <span className="text-white text-xs">
                            {ft.teamName?.length > 12 ? ft.teamName.slice(0, 12) : ft.teamName}
                          </span>
                          <span className="text-green-400 text-xs font-semibold">+{ft.matchPoints}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TeamFilterBtn({ code, active, onClick }) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_COLORS[code] || '#666';

  return (
    <button
      onClick={onClick}
      className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer transition ${
        active ? 'border-2 border-white' : 'border-2 border-transparent'
      }`}
      style={{ backgroundColor: color }}
    >
      {imgError ? (
        <span className="text-white font-bold text-xs">{code}</span>
      ) : (
        <img
          src={`/images/teams/${code}.webp`}
          alt={code}
          className="w-8 h-8 object-contain"
          onError={() => setImgError(true)}
        />
      )}
    </button>
  );
}

function TeamScore({ code, team, isWinner, className = '' }) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_COLORS[code] || '#666';

  return (
    <div className={`min-w-0 text-center flex flex-col items-center ${className}`}>
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center border-2 flex-shrink-0"
        style={{ backgroundColor: color + '33', borderColor: color }}
      >
        {imgError ? (
          <span className="font-bold text-sm" style={{ color }}>{code}</span>
        ) : (
          <img src={`/images/teams/${code}.webp`} alt={code}
            className="w-10 h-10 object-contain" onError={() => setImgError(true)} />
        )}
      </div>
      <p className={`text-2xl font-bold mt-2 ${isWinner ? 'text-ipl-gold' : 'text-white'}`}>
        {code}
      </p>
      <p className="text-xs text-gray-400 mt-1 leading-tight break-words w-full px-1">
        {team}
      </p>
    </div>
  );
}

export default Matches;
