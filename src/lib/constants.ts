export const IPL_TEAM_COLORS: Record<string, string> = {
  CSK: '#f5a623', MI: '#005da0', RCB: '#c8102e', KKR: '#3a225d',
  SRH: '#f7612c', DC: '#0078bc', RR: '#254aa5', PBKS: '#aa4545',
  GT: '#1c1c1c', LSG: '#a4c639'
};

export const IPL_TEAMS = [
  { code: 'CSK', name: 'Chennai Super Kings', color: '#f5a623' },
  { code: 'MI', name: 'Mumbai Indians', color: '#005da0' },
  { code: 'RCB', name: 'Royal Challengers Bengaluru', color: '#c8102e' },
  { code: 'KKR', name: 'Kolkata Knight Riders', color: '#3a225d' },
  { code: 'SRH', name: 'Sunrisers Hyderabad', color: '#f7612c' },
  { code: 'DC', name: 'Delhi Capitals', color: '#0078bc' },
  { code: 'RR', name: 'Rajasthan Royals', color: '#254aa5' },
  { code: 'PBKS', name: 'Punjab Kings', color: '#aa4545' },
  { code: 'GT', name: 'Gujarat Titans', color: '#1c1c1c' },
  { code: 'LSG', name: 'Lucknow Super Giants', color: '#a4c639' }
];

export const JERSEY_COLORS: Record<string, string> = {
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

export function getJerseyColor(teamName: string): string {
  for (const [key, color] of Object.entries(JERSEY_COLORS)) {
    if (teamName.includes(key)) return color;
  }
  return '#1a9fe0';
}

export function cleanResult(result: string): string {
  if (!result) return '';
  return result.replace(/\s*\(\d+b rem\)/gi, '').trim();
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
