'use client';

import { useState } from 'react';
import { useAuth } from '@clerk/nextjs';

interface SyncButtonProps {
  onMessageChange?: (message: string | null) => void;
}

export function SyncButton({ onMessageChange }: SyncButtonProps) {
  const [loading, setLoading] = useState(false);
  const { getToken } = useAuth();

  const handleSync = async () => {
    setLoading(true);
    onMessageChange?.(null);

    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/email/sync`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to sync emails');
      }

      const data = await response.json();
      onMessageChange?.(`Successfully synced emails.`);
    } catch (error: any) {
      onMessageChange?.(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleSync}
      disabled={loading}
      className="btn btn-primary disabled:opacity-50"
    >
      {loading ? 'Syncing...' : 'Sync Emails'}
    </button>
  );
}
