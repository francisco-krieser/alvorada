'use client';

import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import Link from 'next/link';
import { SyncButton } from '@/components/SyncButton';
import { useState } from 'react';

export default function Home() {
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  return (
    <div className="min-h-screen">
      <header className="bg-white shadow">
        <div className="container py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Alvorada</h1>
          <div className="flex items-center gap-4">
            <SignedOut>
              <SignInButton>
                <button className="btn btn-secondary">Sign In</button>
              </SignInButton>
              <SignUpButton>
                <button className="btn btn-primary">Sign Up</button>
              </SignUpButton>
            </SignedOut>
            <SignedIn>
              <UserButton />
            </SignedIn>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <SignedOut>
          <div className="card max-w-2xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Welcome to Alvorada</h2>
            <p className="text-gray-600 mb-6">
              Connect your Outlook mailbox and get AI-powered insights on your email threads.
            </p>
            <div className="flex gap-4 justify-center">
              <SignInButton>
                <button className="btn btn-primary">Sign In</button>
              </SignInButton>
              <SignUpButton>
                <button className="btn btn-secondary">Sign Up</button>
              </SignUpButton>
            </div>
          </div>
        </SignedOut>

        <SignedIn>
          <div className="card max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold mb-4">Sync Your Emails</h2>
            <p className="text-gray-600 mb-6">
              Connect your Microsoft account and sync your latest emails to get AI-powered insights.
            </p>
            <div className="flex gap-4">
              <SyncButton onMessageChange={setSyncMessage} />
              <Link href="/threads" className="btn btn-secondary">
                View Threads
              </Link>
            </div>
            {syncMessage && (
              <p className={`mt-2 text-sm ${syncMessage.includes('Success') ? 'text-green-600' : 'text-red-600'}`}>
                {syncMessage}
              </p>
            )}
          </div>
        </SignedIn>
      </main>
    </div>
  );
}
