'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { ThreadDetail as ThreadDetailType } from '@alvorada/shared';

export function ThreadDetail({ threadId }: { threadId: string }) {
  const [thread, setThread] = useState<ThreadDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { getToken } = useAuth();

  useEffect(() => {
    const fetchThread = async () => {
      try {
        const token = await getToken();
        if (!token) {
          throw new Error('Not authenticated');
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
        const response = await fetch(`${apiUrl}/threads/${threadId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch thread');
        }

        const data = await response.json();
        setThread(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchThread();
  }, [threadId, getToken]);

  if (loading) {
    return <div className="card">Loading thread...</div>;
  }

  if (error || !thread) {
    return <div className="card text-red-600">Error: {error || 'Thread not found'}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h1 className="text-2xl font-bold mb-4">{thread.subject}</h1>
        <div className="text-sm text-gray-600 space-y-1">
          <p>Conversation ID: {thread.conversationId}</p>
          <p>Last updated: {new Date(thread.lastUpdated).toLocaleString()}</p>
          <p>{thread.messages.length} messages</p>
        </div>
      </div>

      {thread.insights && (
        <div className="card">
          <h2 className="text-xl font-bold mb-4">AI Insights</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Summary</h3>
              <p className="text-gray-700">{thread.insights.summary}</p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Participants</h3>
              <p className="text-gray-700">{thread.insights.participants.join(', ')}</p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Topics</h3>
              <div className="flex flex-wrap gap-2">
                {thread.insights.topics.map((topic, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Action Items</h3>
              <ul className="list-disc list-inside space-y-1">
                {thread.insights.actionItems?.map((item, idx) => (
                  <li key={idx} className="text-gray-700">
                    {item.task} (Owner: {item.owner})
                  </li>
                )) || <li className="text-gray-500">No action items</li>}
              </ul>
            </div>
            <div className="flex gap-4">
              <div>
                <span className="font-semibold">Urgency: </span>
                <span
                  className={`px-2 py-1 rounded text-sm ${
                    thread.insights.urgency === 'high'
                      ? 'bg-red-100 text-red-800'
                      : thread.insights.urgency === 'medium'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-green-100 text-green-800'
                  }`}
                >
                  {thread.insights.urgency}
                </span>
              </div>
              <div>
                <span className="font-semibold">Requires Response: </span>
                <span>{thread.insights.requiresResponse ? 'Yes' : 'No'}</span>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Attachments</h3>
              <p className="text-gray-700">
                {thread.insights.attachmentCount} attachments
                {thread.insights.attachmentTypes.length > 0 && (
                  <> ({thread.insights.attachmentTypes.join(', ')})</>
                )}
              </p>
              {thread.insights.attachmentMentions.length > 0 && (
                <p className="text-sm text-gray-600 mt-1">
                  Mentions: {thread.insights.attachmentMentions.join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="text-xl font-bold mb-4">Messages</h2>
        <div className="space-y-4">
          {thread.messages.map((message) => (
            <div key={message.id} className="border-l-4 border-blue-500 pl-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-semibold">{message.from}</p>
                  <p className="text-sm text-gray-600">
                    To: {message.to.join(', ')}
                    {message.cc.length > 0 && ` | CC: ${message.cc.join(', ')}`}
                  </p>
                </div>
                <p className="text-sm text-gray-500">
                  {new Date(message.sentAt).toLocaleString()}
                </p>
              </div>
              <p className="text-sm font-medium mb-2">{message.subject}</p>
              <p className="text-gray-700 whitespace-pre-wrap text-sm">
                {message.bodyText.substring(0, 500)}
                {message.bodyText.length > 500 && '...'}
              </p>
              {message.attachments.length > 0 && (
                <div className="mt-2 text-sm text-gray-600">
                  <span className="font-semibold">Attachments: </span>
                  {message.attachments.map((att, idx) => (
                    <span key={att.id}>
                      {att.filename} ({att.mimeType}, {att.size} bytes)
                      {idx < message.attachments.length - 1 && ', '}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
