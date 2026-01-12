import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ThreadsList } from '@/components/ThreadsList';

export default async function ThreadsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/');
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white shadow">
        <div className="container py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold">
            Alvorada
          </Link>
          <Link href="/" className="btn btn-secondary">
            Home
          </Link>
        </div>
      </header>

      <main className="container py-8">
        <h1 className="text-3xl font-bold mb-6">Email Threads</h1>
        <ThreadsList />
      </main>
    </div>
  );
}
