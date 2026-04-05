import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { apiFetch } from '../hooks/useApi';
import PlayerAvatar from '../components/PlayerAvatar';

const IPL_COLORS = {
  CSK: '#f5a623', MI: '#005da0', RCB: '#c8102e', KKR: '#3a225d',
  SRH: '#f7612c', DC: '#0078bc', RR: '#254aa5', PBKS: '#aa4545',
  GT: '#1c1c1c', LSG: '#a4c639',
};

const TEAM_CODES = ['CSK', 'DC', 'GT', 'KKR', 'LSG', 'MI', 'PBKS', 'RR', 'RCB', 'SRH'];
const ROLES = ['All', 'Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'];
const SORT_OPTIONS = [
  { value: 'points', label: 'Most points' },
  { value: 'name', label: 'Name A-Z' },
  { value: 'role', label: 'By role' },
];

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

function Players() {
  const { data: players, loading, error } = useApi('/api/players');
  const navigate = useNavigate();
  const [filterTeam, setFilterTeam] = useState('All');
  const [filterRole, setFilterRole] = useState('All');
  const [sortBy, setSortBy] = useState('points');
  const [visibleCount, setVisibleCount] = useState(24);
  const [ownerMap, setOwnerMap] = useState({});

  useEffect(() => {
    const fetchOwnership = async () => {
      try {
        const teams = await apiFetch('/api/teams');
        const map = {};
        await Promise.all(
          (teams || []).map(async (ft) => {
            try {
              const teamData = await apiFetch(`/api/teams/${ft.teamId}`);
              (teamData.players || []).forEach(p => {
                if (p.playerId) {
                  map[p.playerId] = {
                    teamName: ft.teamName,
                    ownerName: ft.ownerName || '',
                    jerseyColor: getJerseyColor(ft.teamName),
                  };
                }
              });
            } catch {}
          })
        );
        setOwnerMap(map);
      } catch {}
    };
    fetchOwnership();
  }, []);

  useEffect(() => {
    setVisibleCount(24);
  }, [filterTeam, filterRole, sortBy]);

  const filtered = useMemo(() => {
    let list = players || [];
    if (filterTeam !== 'All') list = list.filter(p => p.teamCode === filterTeam);
    if (filterRole !== 'All') list = list.filter(p => p.role === filterRole);
    if (sortBy === 'points') list = [...list].sort((a, b) => b.seasonTotal - a.seasonTotal);
    if (sortBy === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'role') list = [...list].sort((a, b) => a.role.localeCompare(b.role));
    return list;
  }, [players, filterTeam, filterRole, sortBy]);

  const visible = filtered.slice(0, visibleCount);
  const sortLabel = SORT_OPTIONS.find(o => o.value === sortBy)?.label || '';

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

  return (
    <div className="bg-ipl-navy min-h-screen pt-20 px-4 md:px-8 max-w-6xl mx-auto">
      {/* Header */}
      <h1 className="text-3xl font-bold text-white">Players</h1>
      <p className="text-sm text-gray-400 mt-1">
        IPL 2026 · {players?.length || 0} players across 10 teams
      </p>

      {/* Filters */}
      <div className="mt-6 space-y-4">
        {/* Team filter */}
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Team</p>
          <div className="flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => setFilterTeam('All')}
              className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition ${
                filterTeam === 'All' ? 'bg-ipl-gold text-black' : 'bg-ipl-elevated text-gray-400'
              }`}
            >
              All
            </button>
            {TEAM_CODES.map(code => (
              <TeamFilterCircle key={code} code={code} active={filterTeam === code}
                onClick={() => setFilterTeam(filterTeam === code ? 'All' : code)} />
            ))}
          </div>
        </div>

        {/* Role filter */}
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Role</p>
          <div className="flex flex-wrap gap-2">
            {ROLES.map(role => (
              <button
                key={role}
                onClick={() => setFilterRole(role)}
                className={`px-4 py-1.5 rounded-full text-sm transition ${
                  filterRole === role
                    ? 'bg-ipl-gold text-black font-semibold'
                    : 'bg-ipl-elevated text-gray-400 border border-ipl-border hover:border-gray-500'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Sort */}
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Sort</p>
          <div className="relative w-full md:w-64">
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="bg-ipl-card border border-ipl-border text-white rounded-xl px-4 py-3 w-full appearance-none cursor-pointer focus:outline-none focus:border-ipl-gold"
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▼</span>
          </div>
        </div>
      </div>

      {/* Results count */}
      <p className="mt-6 mb-4 text-sm text-gray-400">
        Showing <span className="text-ipl-gold font-semibold">{filtered.length}</span> players · sorted by {sortLabel}
      </p>

      {/* Player grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {visible.map(player => {
          const owner = ownerMap[player._id];
          return (
            <div
              key={player._id}
              className="bg-ipl-card border border-ipl-border rounded-xl p-4 cursor-pointer hover:border-ipl-gold hover:bg-ipl-elevated transition"
              onClick={() => navigate(`/players/${player._id}`)}
            >
              <div className="relative flex justify-center mb-3">
                <PlayerAvatar player={{ _id: player._id, name: player.name, imageUrl: player.imageUrl }} size="lg" />
                <FranchiseBadge code={player.teamCode} />
              </div>
              <p className="text-white font-semibold text-sm text-center truncate">{player.name}</p>
              <p className="text-gray-400 text-xs text-center mt-0.5">{player.role}</p>
              <div className="mt-2 text-center">
                {player.seasonTotal > 0 ? (
                  <>
                    <p className="text-ipl-gold font-bold text-xl">+{player.seasonTotal}</p>
                    <p className="text-gray-400 text-xs">season pts</p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-600 text-lg">—</p>
                    <p className="text-gray-600 text-xs">no matches</p>
                  </>
                )}
              </div>
              <div className="mt-2 text-center">
                {owner ? (
                  <>
                    <p className="text-xs truncate" style={{ color: owner.jerseyColor }}>{owner.teamName}</p>
                    <p className="text-gray-500 text-xs">{owner.ownerName}</p>
                  </>
                ) : (
                  <p className="text-gray-600 text-xs">Unowned</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Load more */}
      {visibleCount < filtered.length && (
        <div className="mt-6 mb-8 text-center">
          <button
            onClick={() => setVisibleCount(prev => prev + 24)}
            className="bg-ipl-card border border-ipl-border text-white px-6 py-3 rounded-xl hover:border-ipl-gold transition"
          >
            Load more · {filtered.length - visibleCount} remaining
          </button>
        </div>
      )}

      {visibleCount >= filtered.length && <div className="pb-8" />}
    </div>
  );
}

function TeamFilterCircle({ code, active, onClick }) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_COLORS[code] || '#666';

  return (
    <button
      onClick={onClick}
      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition ${
        active ? 'border-2 border-white' : 'border-2 border-transparent opacity-60 hover:opacity-100'
      }`}
      style={{ backgroundColor: active ? color : undefined }}
    >
      {imgError ? (
        <span className="text-white font-bold text-xs">{code}</span>
      ) : (
        <img src={`/images/teams/${code}.webp`} alt={code} className="w-7 h-7 object-contain"
          onError={() => setImgError(true)} />
      )}
    </button>
  );
}

function FranchiseBadge({ code }) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_COLORS[code] || '#666';

  return (
    <div
      className="absolute bottom-0 right-1/4 translate-x-1/2 w-6 h-6 rounded-full border-2 border-ipl-card flex items-center justify-center"
      style={{ backgroundColor: color }}
    >
      {imgError ? (
        <span className="text-white text-xs font-bold" style={{ fontSize: '0.5rem' }}>{code}</span>
      ) : (
        <img src={`/images/teams/${code}.webp`} alt={code} className="w-4 h-4 object-contain"
          onError={() => setImgError(true)} />
      )}
    </div>
  );
}

export default Players;
