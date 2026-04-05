import Jersey from './Jersey';

function TeamStandings({ teams = [], onTeamClick, context = 'season' }) {
  const rank1 = teams.find(t => t.rank === 1);
  const rank2 = teams.find(t => t.rank === 2);
  const rank3 = teams.find(t => t.rank === 3);
  const rest = teams.filter(t => t.rank > 3);

  return (
    <div>
      {/* Podium */}
      {rank1 && rank2 && rank3 && (
        <div className="flex flex-col sm:flex-row items-end justify-center gap-3 mb-8">
          <PodiumCard team={rank2} rank={2} onTeamClick={onTeamClick} context={context} />
          <PodiumCard team={rank1} rank={1} onTeamClick={onTeamClick} context={context} />
          <PodiumCard team={rank3} rank={3} onTeamClick={onTeamClick} context={context} />
        </div>
      )}

      {/* List */}
      {rest.length > 0 && (
        <div>
          <div className="flex text-xs text-gray-500 uppercase px-3 pb-2 border-b border-ipl-border">
            <span className="flex-1">Fantasy Team</span>
            <span className="w-28 text-right">Last Match</span>
            <span className="w-28 text-right">Season Pts</span>
          </div>
          {rest.map(team => {
            const lmp = team.lastMatchPoints || 0;
            const lmpColor = lmp > 0 ? 'text-green-400' : lmp < 0 ? 'text-red-400' : 'text-gray-500';
            return (
              <div
                key={team.teamId}
                className="flex items-center px-3 py-3 border-b border-ipl-border cursor-pointer hover:bg-ipl-elevated transition rounded"
                onClick={() => onTeamClick?.(team.teamId)}
              >
                <div className="w-8 text-gray-500 text-sm text-center flex-shrink-0">{team.rank}</div>
                <div className="ml-2 flex-shrink-0">
                  <Jersey color={team.jerseyColor || '#1a9fe0'} size="sm" />
                </div>
                <div className="flex-1 ml-3 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{team.teamName}</p>
                  <p className="text-gray-400 text-xs">{team.ownerName}</p>
                </div>
                <div className="w-28 text-right flex-shrink-0">
                  <span className={lmpColor}>
                    {lmp > 0 ? '+' : ''}{lmp}
                  </span>
                </div>
                <div className="w-28 text-right flex-shrink-0">
                  <span className="text-white font-semibold">{team.seasonTotal.toLocaleString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PodiumCard({ team, rank, onTeamClick, context }) {
  if (!team) return null;

  const borderColor = rank === 1 ? 'border-yellow-400' : rank === 2 ? 'border-gray-400' : 'border-orange-400';
  const rankColor = rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-gray-300' : 'text-orange-400';
  const rankSize = rank === 1 ? 'text-3xl' : 'text-2xl';
  const jerseySize = rank === 1 ? 'lg' : 'md';
  const ptsSize = rank === 1 ? 'text-3xl' : 'text-2xl';
  const extraClass = rank === 1 ? 'pt-6 shadow-lg shadow-yellow-400/20' : '';

  let mainPts, mainLabel, secondaryValue, secondaryLabel, secondaryColor;
  if (context === 'match') {
    mainPts = team.matchPoints || 0;
    mainLabel = 'pts this match';
    secondaryValue = team.seasonTotal.toLocaleString();
    secondaryLabel = 'season total';
    secondaryColor = 'text-gray-400';
  } else {
    mainPts = team.seasonTotal;
    mainLabel = 'season pts';
    const lmp = team.lastMatchPoints || 0;
    secondaryValue = `${lmp > 0 ? '+' : ''}${lmp}`;
    secondaryLabel = 'last match';
    secondaryColor = lmp >= 0 ? 'text-green-400' : 'text-red-400';
  }

  return (
    <div
      className={`bg-ipl-card border-2 ${borderColor} rounded-xl p-4 ${extraClass} w-full max-w-xs cursor-pointer hover:bg-ipl-elevated transition`}
      onClick={() => onTeamClick?.(team.teamId)}
    >
      <div className="text-center">
        <p className={`${rankColor} font-bold ${rankSize}`}>{rank}</p>
        <div className="flex justify-center mt-2">
          <Jersey color={team.jerseyColor || '#1a9fe0'} size={jerseySize} />
        </div>
        <p className="text-white font-semibold text-base mt-2 truncate">{team.teamName}</p>
        <p className="text-gray-400 text-sm">{team.ownerName}</p>
        <p className={`${ptsSize} font-bold text-white mt-2`}>
          {typeof mainPts === 'number' ? mainPts.toLocaleString() : mainPts}
        </p>
        <p className="text-xs text-gray-400">{mainLabel}</p>
        <p className={`text-sm mt-1 ${secondaryColor}`}>
          {secondaryValue} <span className="text-gray-500">{secondaryLabel}</span>
        </p>
      </div>
    </div>
  );
}

export default TeamStandings;
