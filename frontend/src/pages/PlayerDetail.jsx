import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { apiFetch } from '../hooks/useApi';
import PlayerAvatar from '../components/PlayerAvatar';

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

function PlayerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: player, loading, error } = useApi(`/api/players/${id}`);
  const [ownerInfo, setOwnerInfo] = useState(null);

  useEffect(() => {
    if (!id) return;
    const fetchOwner = async () => {
      try {
        const teams = await apiFetch('/api/teams');
        for (const ft of (teams || [])) {
          try {
            const teamData = await apiFetch(`/api/teams/${ft.teamId}`);
            const found = (teamData.players || []).find(p => p.playerId === id);
            if (found) {
              setOwnerInfo({
                teamName: ft.teamName,
                ownerName: ft.ownerName || '',
                jerseyColor: getJerseyColor(ft.teamName),
                teamId: ft.teamId,
              });
              return;
            }
          } catch {}
        }
      } catch {}
    };
    fetchOwner();
  }, [id]);

  if (loading) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-ipl-gold text-xl">Loading...</p>
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="bg-ipl-navy min-h-screen flex items-center justify-center">
        <p className="text-red-400">{error || 'Player not found'}</p>
      </div>
    );
  }

  const matches = player.perMatchPoints || [];
  const matchCount = matches.length;
  const best = matchCount > 0 ? Math.max(...matches.map(m => m.points)) : 0;
  const avg = matchCount > 0 ? Math.round(player.seasonTotal / matchCount) : 0;

  return (
    <div className="bg-ipl-navy min-h-screen">
      {/* Back nav */}
      <div className="pt-16 bg-ipl-navy border-b border-ipl-border">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-3">
          <button onClick={() => navigate('/players')} className="text-gray-400 text-sm hover:text-white transition">
            ← Players
          </button>
        </div>
      </div>

      {/* Hero */}
      <div className="bg-ipl-card border-b border-ipl-border">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 flex items-center gap-6">
          <PlayerAvatar player={{ _id: player._id, name: player.name, imageUrl: player.imageUrl }} size="lg" />
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white">{player.name}</h1>
            <p className="text-gray-400 text-sm mt-1 flex items-center gap-1">
              {player.role} ·
              <TeamBadge code={player.teamCode} />
              {player.currentTeam}
            </p>
            {ownerInfo ? (
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: ownerInfo.jerseyColor }} />
                <span className="text-sm font-medium" style={{ color: ownerInfo.jerseyColor }}>{ownerInfo.teamName}</span>
                <span className="text-gray-400 text-sm">· {ownerInfo.ownerName}</span>
                <button onClick={() => navigate(`/teams/${ownerInfo.teamId}`)} className="text-ipl-blue text-xs cursor-pointer ml-2 hover:underline">
                  → view team
                </button>
              </div>
            ) : (
              <p className="text-gray-500 text-sm mt-2">Not in any fantasy team</p>
            )}
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-3xl font-bold text-ipl-gold">
              {player.seasonTotal > 0 ? '+' : ''}{player.seasonTotal}
            </p>
            <p className="text-gray-400 text-xs">season pts</p>
          </div>
        </div>
      </div>

      {/* Stat boxes */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-6xl mx-auto px-4 md:px-8">
        <StatBox value={matchCount} label="matches played" valueClass="text-white font-bold text-2xl" />
        <StatBox value={best > 0 ? `+${best}` : '0'} label="best match" valueClass="text-ipl-gold font-bold text-2xl" />
        <StatBox value={avg} label="avg per match" valueClass="text-white font-bold text-2xl" />
        <StatBox value={player.role} label="position" valueClass="text-white font-bold text-lg" />
      </div>

      {/* Per match breakdown */}
      <div className="mt-8 max-w-6xl mx-auto px-4 md:px-8 pb-8">
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-4">Match by Match</p>

        {matches.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No matches played yet</p>
        ) : (
          matches.map(m => {
            const bd = m.breakdown || {};
            return (
              <div key={m.espnMatchId} className="bg-ipl-card border border-ipl-border rounded-xl p-4 mb-3">
                <div className="flex justify-between">
                  <div>
                    <p className="text-gray-400 text-xs">Match {m.matchNumber}</p>
                    <p className="text-white font-semibold text-sm mt-0.5">{m.team1} vs {m.team2}</p>
                    <p className="text-gray-500 text-xs">
                      {m.matchDate ? new Date(m.matchDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold text-2xl ${m.points >= 0 ? 'text-ipl-gold' : 'text-red-400'}`}>
                      {m.points > 0 ? '+' : ''}{m.points}
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-ipl-border flex flex-wrap gap-2">
                  {bd.battingTotal !== 0 && (
                    <span className={`bg-ipl-elevated rounded-full px-3 py-1 text-xs ${bd.battingTotal > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {bd.battingTotal > 0 ? '+' : ''}{bd.battingTotal} bat
                    </span>
                  )}
                  {bd.bowlingTotal !== 0 && (
                    <span className="bg-ipl-elevated rounded-full px-3 py-1 text-xs text-blue-400">
                      {bd.bowlingTotal > 0 ? '+' : ''}{bd.bowlingTotal} bowl
                    </span>
                  )}
                  {bd.fieldingTotal !== 0 && (
                    <span className="bg-ipl-elevated rounded-full px-3 py-1 text-xs text-purple-400">
                      +{bd.fieldingTotal} field
                    </span>
                  )}
                  {bd.motmPts > 0 && (
                    <span className="bg-ipl-elevated rounded-full px-3 py-1 text-xs text-ipl-gold">
                      +25 MOTM
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function TeamBadge({ code }) {
  const [imgError, setImgError] = useState(false);
  return imgError ? null : (
    <img src={`/images/teams/${code}.webp`} alt={code} className="w-4 h-4 inline mr-1"
      onError={() => setImgError(true)} />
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

export default PlayerDetail;
