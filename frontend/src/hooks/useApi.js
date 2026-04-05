import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const BASE_URL = 'http://localhost:5050';

export default function useApi(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trigger, setTrigger] = useState(0);

  const refetch = useCallback(() => {
    setTrigger(t => t + 1);
  }, []);

  useEffect(() => {
    if (!path) return;
    setLoading(true);
    setError(null);

    axios
      .get(BASE_URL + path)
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [path, trigger]);

  return { data, loading, error, refetch };
}

export async function apiFetch(path) {
  const res = await axios.get(BASE_URL + path);
  return res.data.data;
}
