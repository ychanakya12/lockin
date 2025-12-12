'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from './ui/button'
import { Input } from './ui/input'

export default function LoginForm() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        const supabase = createClient()
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                emailRedirectTo: `${location.origin}/auth/callback`,
            },
        })

        if (error) {
            setMessage(error.message)
        } else {
            setMessage('Check your email for the magic link!')
        }
        setLoading(false)
    }

    return (
        <div className="w-full max-w-md space-y-8 text-center p-6 bg-card border border-border rounded-xl shadow-[0_0_50px_-12px_var(--primary)]">
            <h1 className="text-4xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500">
                LockIn
            </h1>
            <p className="text-muted-foreground">Focus on today. Forget the rest.</p>
            <form onSubmit={handleLogin} className="space-y-4 pt-4">
                <Input
                    type="email"
                    placeholder="Enter your email"
                    className="w-full px-4 py-6 text-lg bg-background/50 border-input focus:border-primary"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <Button
                    disabled={loading}
                    className="w-full py-6 text-lg bg-primary text-black font-bold hover:opacity-90 transition-all shadow-[0_0_20px_-5px_var(--primary)]"
                >
                    {loading ? 'Sending...' : 'Send Magic Link'}
                </Button>
            </form>
            {message && <p className="text-sm text-primary mt-4 animate-pulse">{message}</p>}
        </div>
    )
}
