import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const links = [
  { to: '/', label: 'Leaderboard' },
  { to: '/teams', label: 'Teams' },
  { to: '/matches', label: 'Matches' },
  { to: '/players', label: 'Players' },
];

function Navbar() {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  function isActive(to) {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  }

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-ipl-navy border-b border-ipl-border px-4 md:px-8 py-3 flex items-center justify-between">
        <Link to="/" className="text-ipl-gold font-bold text-xl">
          IPL Fantasy 2026
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-6">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm font-medium pb-1 transition ${
                isActive(link.to)
                  ? 'text-ipl-gold border-b-2 border-ipl-gold'
                  : 'text-white hover:text-ipl-gold'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-white text-2xl"
          onClick={() => setDrawerOpen(true)}
        >
          &#9776;
        </button>
      </nav>

      {/* Mobile drawer overlay */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="fixed top-0 left-0 h-full w-64 bg-ipl-navy border-r border-ipl-border p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-ipl-gold font-bold text-xl mb-4">
              IPL Fantasy 2026
            </div>
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setDrawerOpen(false)}
                className={`text-lg font-medium py-2 transition ${
                  isActive(link.to)
                    ? 'text-ipl-gold'
                    : 'text-white hover:text-ipl-gold'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;
