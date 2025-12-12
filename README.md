# LockIn

Minimalist, high-performance To-Do list focused on daily productivity.

## Setup Instructions

### 1. Supabase Setup
1. Create a new Supabase project.
2. Go to the SQL Editor and run the contents of `supabase/schema.sql`.
3. Go to Project Settings > API and copy the `URL` and `anon` public key.

### 2. Environment Variables
Create a file `.env.local` in the root of the project:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Run Locally
```bash
npm run dev
```

### 4. Deployment
Deploy to Vercel. Ensure you add the Environment Variables in the Vercel project settings.
