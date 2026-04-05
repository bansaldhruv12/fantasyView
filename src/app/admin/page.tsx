"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from "react";

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState("unresolved");
  const [unresolved, setUnresolved] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [mappings, setMappings] = useState<any[]>([]);
  const [mappingSearch, setMappingSearch] = useState("");
  const [recalcStatus, setRecalcStatus] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{
    msg: string;
    type: string;
  } | null>(null);

  // Resolve modal state
  const [resolveTarget, setResolveTarget] = useState<any>(null);
  const [playerSearch, setPlayerSearch] = useState("");
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);

  function showToast(msg: string, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function fetchWithAuth(path: string, options: RequestInit = {}) {
    const res = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    return data.data;
  }

  async function handleLogin() {
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success && data.data?.token) {
        setToken(data.data.token);
      } else {
        setLoginError(data.error || "Invalid credentials");
      }
    } catch {
      setLoginError("Connection failed");
    }
    setLoginLoading(false);
  }

  // Fetch data when logged in
  useEffect(() => {
    if (!token) return;
    fetchUnresolved();
    fetchMatches();
    fetchMappings();
    fetchPlayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function fetchUnresolved() {
    try {
      const data = await fetchWithAuth("/api/admin/unresolved");
      setUnresolved(data || []);
    } catch {
      /* ignore */
    }
  }

  async function fetchMatches() {
    try {
      const res = await fetch("/api/matches");
      const data = await res.json();
      setMatches(data.data || []);
    } catch {
      /* ignore */
    }
  }

  async function fetchMappings() {
    try {
      const data = await fetchWithAuth("/api/admin/mappings");
      setMappings(data || []);
    } catch {
      /* ignore */
    }
  }

  async function fetchPlayers() {
    try {
      const res = await fetch("/api/players");
      const data = await res.json();
      setAllPlayers(data.data || []);
    } catch {
      /* ignore */
    }
  }

  async function handleResolve() {
    if (!resolveTarget || !selectedPlayer) return;
    try {
      await fetchWithAuth("/api/admin/resolve", {
        method: "POST",
        body: JSON.stringify({
          unresolvedId: resolveTarget._id,
          playerId: selectedPlayer._id,
        }),
      });
      showToast(
        `Resolved: ${resolveTarget.espnName} \u2192 ${selectedPlayer.name}`
      );
      setResolveTarget(null);
      setSelectedPlayer(null);
      setPlayerSearch("");
      fetchUnresolved();
    } catch {
      showToast("Failed to resolve", "error");
    }
  }

  // --- LOGIN SCREEN ---
  if (!token) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="bg-card border border-border rounded-2xl p-8 w-full max-w-sm">
          <p className="text-4xl text-center mb-2">&#128272;</p>
          <h1 className="text-2xl font-bold text-white text-center">
            Admin Panel
          </h1>
          <p className="text-gray-400 text-sm text-center mt-1 mb-6">
            IPL Fantasy League 2026
          </p>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@iplf.in"
                className="bg-muted border border-border text-white rounded-xl px-4 py-3 w-full focus:outline-none focus:border-primary"
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-muted border border-border text-white rounded-xl px-4 py-3 w-full focus:outline-none focus:border-primary"
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </div>

            {loginError && (
              <p className="text-red-400 text-sm text-center">{loginError}</p>
            )}

            <button
              onClick={handleLogin}
              disabled={loginLoading}
              className="bg-primary text-black font-bold w-full py-3 rounded-xl hover:brightness-110 transition disabled:opacity-50"
            >
              {loginLoading ? "Logging in..." : "Login"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ADMIN DASHBOARD ---
  const filteredMappings = mappings.filter((m: any) => {
    if (!mappingSearch) return true;
    const q = mappingSearch.toLowerCase();
    return (
      (m.canonicalName || "").toLowerCase().includes(q) ||
      (m.espnName || "").toLowerCase().includes(q)
    );
  });

  const searchResults =
    playerSearch.length >= 2
      ? allPlayers
          .filter((p: any) =>
            p.name.toLowerCase().includes(playerSearch.toLowerCase())
          )
          .slice(0, 5)
      : [];

  return (
    <div className="min-h-screen bg-background pt-4 px-4 md:px-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
          <p className="text-gray-400 text-sm mt-1">
            IPL Fantasy League 2026
          </p>
        </div>
        <button
          onClick={() => setToken(null)}
          className="bg-muted border border-border text-gray-400 px-4 py-2 rounded-xl hover:border-red-500 hover:text-red-400 transition text-sm"
        >
          Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 sm:gap-4 border-b border-border mb-6 overflow-x-auto">
        {[
          { key: "unresolved", label: "Unresolved Players" },
          { key: "recalculate", label: "Recalculate Matches" },
          { key: "mappings", label: "Player Mappings" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm ${
              activeTab === tab.key
                ? "text-primary border-b-2 border-primary font-semibold"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Unresolved */}
      {activeTab === "unresolved" && (
        <div className="pb-8">
          {unresolved.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-2">&#9989;</p>
              <p className="text-green-400">
                No unresolved players &mdash; all names resolved!
              </p>
            </div>
          ) : (
            <>
              <span className="bg-red-900 text-red-300 rounded-full px-3 py-1 text-sm mb-4 inline-block">
                {unresolved.length} unresolved
              </span>
              {unresolved.map((u: any) => (
                <div
                  key={u._id}
                  className="bg-card border border-border rounded-xl p-4 mb-3"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-white font-semibold">{u.espnName}</p>
                      <p className="text-gray-400 text-xs mt-0.5">
                        Match: {u.matchId?.team1Code || "?"} vs{" "}
                        {u.matchId?.team2Code || "?"} (M
                        {u.matchId?.matchNumber || "?"})
                      </p>
                      <p className="text-gray-500 text-xs">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString()
                          : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setResolveTarget(u);
                        setSelectedPlayer(null);
                        setPlayerSearch("");
                      }}
                      className="bg-primary text-black text-sm px-3 py-1.5 rounded-lg font-semibold hover:brightness-110"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Tab 2: Recalculate */}
      {activeTab === "recalculate" && (
        <div className="pb-8">
          {[...matches]
            .sort((a: any, b: any) => (b.matchNumber || 0) - (a.matchNumber || 0))
            .map((m: any) => (
              <div
                key={m.espnMatchId}
                className="bg-card border border-border rounded-xl p-4 mb-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-gray-400 text-xs">
                    Match {m.matchNumber}
                  </p>
                  <p className="text-white font-semibold">
                    {m.team1Code} vs {m.team2Code}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {m.matchDate
                      ? new Date(m.matchDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {recalcStatus[m.espnMatchId] === "running" && (
                    <span className="bg-yellow-900 text-yellow-300 rounded-full px-3 py-1 text-xs">
                      Recalculating...
                    </span>
                  )}
                  {recalcStatus[m.espnMatchId] === "done" && (
                    <span className="bg-green-900 text-green-300 rounded-full px-3 py-1 text-xs">
                      Done &#10003;
                    </span>
                  )}
                  {recalcStatus[m.espnMatchId] === "error" && (
                    <span className="bg-red-900 text-red-300 rounded-full px-3 py-1 text-xs">
                      Error
                    </span>
                  )}
                  <button
                    disabled={recalcStatus[m.espnMatchId] === "running"}
                    onClick={async () => {
                      setRecalcStatus((prev) => ({
                        ...prev,
                        [m.espnMatchId]: "running",
                      }));
                      try {
                        await fetchWithAuth(
                          `/api/admin/recalculate/${m.espnMatchId}`,
                          { method: "POST" }
                        );
                        setRecalcStatus((prev) => ({
                          ...prev,
                          [m.espnMatchId]: "done",
                        }));
                        showToast(`Match ${m.matchNumber} recalculated`);
                      } catch {
                        setRecalcStatus((prev) => ({
                          ...prev,
                          [m.espnMatchId]: "error",
                        }));
                        showToast("Recalculation failed", "error");
                      }
                    }}
                    className="bg-muted border border-border text-white text-sm px-3 py-1.5 rounded-lg hover:border-primary transition disabled:opacity-50"
                  >
                    Recalculate
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Tab 3: Mappings */}
      {activeTab === "mappings" && (
        <div className="pb-8">
          <input
            type="text"
            value={mappingSearch}
            onChange={(e) => setMappingSearch(e.target.value)}
            placeholder="Search by player name or ESPN name..."
            className="bg-muted border border-border text-white rounded-xl px-4 py-3 w-full focus:outline-none focus:border-primary mb-4"
          />
          <p className="text-gray-400 text-sm mb-3">
            {filteredMappings.length} mappings
          </p>
          <div className="w-full bg-card rounded-xl overflow-hidden border border-border">
            <div className="bg-muted text-primary text-xs uppercase px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
              <span>DB Name</span>
              <span>ESPN Name</span>
              <span>CricAPI Name</span>
            </div>
            {filteredMappings.map((m: any) => (
              <div
                key={m._id}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 px-4 py-3 border-t border-border text-sm hover:bg-muted"
              >
                <span className="text-white truncate">
                  {m.playerId?.name || m.canonicalName}
                </span>
                <span className="text-gray-400 truncate">{m.espnName}</span>
                <span className="text-gray-500 truncate">
                  {m.cricApiName}
                  {m.autoResolved && (
                    <span className="text-blue-400 text-xs ml-1">auto</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {resolveTarget && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setResolveTarget(null)}
        >
          <div
            className="bg-card border border-border rounded-2xl p-6 w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold text-white mb-1">
              Resolve Player Mapping
            </h2>
            <p className="text-gray-400 text-sm mb-4">
              ESPN name: {resolveTarget.espnName}
            </p>

            <input
              type="text"
              value={playerSearch}
              onChange={(e) => {
                setPlayerSearch(e.target.value);
                setSelectedPlayer(null);
              }}
              placeholder="Search player by name..."
              className="bg-muted border border-border text-white rounded-xl px-4 py-3 w-full focus:outline-none focus:border-primary mb-3"
            />

            {searchResults.length > 0 && !selectedPlayer && (
              <div className="bg-muted rounded-xl overflow-hidden mb-3">
                {searchResults.map((p: any) => (
                  <div
                    key={p._id}
                    onClick={() => setSelectedPlayer(p)}
                    className="flex items-center justify-between px-4 py-3 border-b border-border last:border-0 cursor-pointer hover:bg-card"
                  >
                    <div>
                      <span className="text-white">{p.name}</span>
                      <span className="text-gray-400 text-xs ml-2">
                        {p.role} &middot; {p.teamCode}
                      </span>
                    </div>
                    <span className="text-primary text-xs">Select</span>
                  </div>
                ))}
              </div>
            )}

            {selectedPlayer && (
              <div className="bg-green-900/30 border border-green-800 rounded-xl px-4 py-3 mb-3 flex items-center gap-2">
                <span className="text-green-400">&#10003;</span>
                <span className="text-white font-medium">
                  {selectedPlayer.name}
                </span>
                <span className="text-gray-400 text-xs">
                  {selectedPlayer.role} &middot; {selectedPlayer.teamCode}
                </span>
              </div>
            )}

            {selectedPlayer && (
              <button
                onClick={handleResolve}
                className="bg-green-600 text-white w-full py-3 rounded-xl font-semibold hover:bg-green-500 transition"
              >
                Confirm Resolve
              </button>
            )}

            <p
              onClick={() => {
                setResolveTarget(null);
                setSelectedPlayer(null);
                setPlayerSearch("");
              }}
              className="text-gray-400 text-sm text-center mt-3 cursor-pointer hover:text-white"
            >
              Cancel
            </p>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-sm ${
            toast.type === "error"
              ? "bg-red-800 text-red-200"
              : "bg-green-800 text-green-200"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
