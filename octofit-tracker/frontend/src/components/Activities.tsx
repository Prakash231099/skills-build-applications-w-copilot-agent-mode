import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes?: number; points?: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch(() => setError('Unable to load activities'));
  }, []);

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {error && <p role="alert">Error: {error}</p>}
      {activities === null && !error && <p role="status">Loading activities...</p>}
      {activities?.length === 0 && <p>No activities available.</p>}
      {activities?.map((activity, index) => (
        <p key={index}>{activity.type} - {activity.minutes ?? 0} minutes - {activity.points ?? 0} points</p>
      ))}
    </CapabilityCard>
  );
}
