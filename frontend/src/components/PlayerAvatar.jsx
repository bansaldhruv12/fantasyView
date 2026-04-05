import { useState } from 'react';

const sizePx = { sm: 32, md: 48, lg: 64 };
const bgColors = ['#1a9fe0', '#f0a500', '#c8102e', '#3a225d', '#f7612c', '#254aa5', '#005da0', '#a4c639'];

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function PlayerAvatar({ player = {}, size = 'md' }) {
  const [showFallback, setShowFallback] = useState(false);
  const px = sizePx[size] || sizePx.md;
  const name = player.name || '';
  const id = player._id || player.playerId;

  if (!id || showFallback) {
    const bg = bgColors[name.length % 8];
    const fontSize = px < 40 ? 'text-xs' : px < 56 ? 'text-sm' : 'text-base';
    return (
      <div
        className={`rounded-full flex items-center justify-center font-bold text-white ${fontSize}`}
        style={{ width: px, height: px, minWidth: px, backgroundColor: bg }}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={`/images/players/${id}-sm.webp`}
      srcSet={`/images/players/${id}-sm.webp 64w, /images/players/${id}-md.webp 128w, /images/players/${id}-lg.webp 192w`}
      sizes="(max-width: 640px) 32px, (max-width: 1024px) 48px, 64px"
      alt={name}
      loading="lazy"
      className="rounded-full object-cover"
      style={{ width: px, height: px, minWidth: px }}
      onError={() => setShowFallback(true)}
    />
  );
}

export default PlayerAvatar;
