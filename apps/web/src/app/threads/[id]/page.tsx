import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ThreadDetail } from '@/components/ThreadDetail';

export default async function ThreadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect('/');
  }

  const { id } = await params;

  return (
    <div className="min-h-screen">
      <header className="bg-white shadow">
        <div className="container py-4 flex justify-between items-center">
          <Link href="/threads" className="text-2xl font-bold">
            Alvorada
          </Link>
          <Link href="/threads" className="btn btn-secondary">
            Back to Threads
          </Link>
        </div>
      </header>

      <main className="container py-8">
        <ThreadDetail threadId={id} />
      </main>
    </div>
  );
}
