import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const BASE_URL = 'http://localhost:5050';
const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [leaderboard, setLeaderboard] = useState(null);
  const [matches, setMatches] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      axios.get(BASE_URL + '/api/leaderboard'),
      axios.get(BASE_URL + '/api/matches')
    ])
      .then(([lbRes, mRes]) => {
        setLeaderboard(lbRes.data.data);
        setMatches(mRes.data.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DataContext.Provider value={{ leaderboard, matches, loading, error }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}

export default DataContext;
