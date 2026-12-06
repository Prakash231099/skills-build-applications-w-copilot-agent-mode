import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string; focus?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'));
  }, []);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      {error && <p role="alert">Error: {error}</p>}
      {suggestions === null && !error && <p role="status">Loading workout suggestions...</p>}
      {suggestions?.length === 0 && <p>No workout suggestions available.</p>}
      {suggestions?.map((suggestion) => (
        <p key={suggestion.title}>{suggestion.title}{suggestion.reason ? ` - ${suggestion.reason}` : ''}</p>
      ))}
    </CapabilityCard>
  );
}
