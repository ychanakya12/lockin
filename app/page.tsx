import { createClient } from '@/lib/supabase/server';
import LockInApp from '@/components/LockInApp';
import LoginForm from '@/components/LoginForm';

export default async function Home() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-8 bg-background selection:bg-primary/20 selection:text-primary">
      {user ? <LockInApp user={user} /> : <LoginForm />}
    </main>
  );
}
