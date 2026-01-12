'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { ThreadListItem } from '@alvorada/shared';

export function ThreadsList() {
  const [threads, setThreads] = useState<ThreadListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { getToken } = useAuth();

  useEffect(() => {
    const fetchThreads = async () => {
      try {
        const token = await getToken();
        if (!token) {
          throw new Error('Not authenticated');
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
        const response = await fetch(`${apiUrl}/threads`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch threads');
        }

        const data = await response.json();
        setThreads(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchThreads();
  }, [getToken]);

  if (loading) {
    return <div className="card">Loading threads...</div>;
  }

  if (error) {
    return <div className="card text-red-600">Error: {error}</div>;
  }

  if (threads.length === 0) {
    return (
      <div className="card">
        <p className="text-gray-600">No threads found. Sync your emails to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {threads.map((thread) => (
        <Link
          key={thread.id}
          href={`/threads/${thread.id}`}
          className="card block hover:shadow-lg transition-shadow"
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h3 className="text-lg font-semibold mb-2">{thread.subject}</h3>
              <p className="text-sm text-gray-600 mb-2">
                {thread.participantsSummary}
              </p>
              <div className="flex gap-4 text-sm text-gray-500">
                <span>{thread.messageCount} messages</span>
                <span>{thread.attachmentCount} attachments</span>
                <span>
                  {new Date(thread.lastUpdated).toLocaleDateString()}
                </span>
              </div>
            </div>
            {thread.urgency && (
              <span
                className={`px-2 py-1 rounded text-xs font-medium ${
                  thread.urgency === 'high'
                    ? 'bg-red-100 text-red-800'
                    : thread.urgency === 'medium'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-green-100 text-green-800'
                }`}
              >
                {thread.urgency}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
