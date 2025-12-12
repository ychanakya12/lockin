'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Check, Trash2, StopCircle, PlayCircle, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Task {
    id: string
    title: string
    is_completed: boolean
    due_date: string | null
    created_at: string
}

export default function LockInApp({ user }: { user: User }) {
    const supabase = createClient()
    const [tasks, setTasks] = useState<Task[]>([])
    const [newTask, setNewTask] = useState('')
    const [lockInMode, setLockInMode] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchTasks = async () => {
            const today = new Date().toISOString().split('T')[0]

            // Fetch tasks that are due today or have no due date (legacy/inbox)
            const { data } = await supabase
                .from('tasks')
                .select('*')
                .or(`due_date.eq.${today},due_date.is.null`)
                .order('is_completed', { ascending: true })
                .order('created_at', { ascending: false })

            if (data) setTasks(data)
            setIsLoading(false)
        }

        fetchTasks()

        const channel = supabase
            .channel('tasks_realtime')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'tasks',
                filter: `user_id=eq.${user.id}`
            }, () => {
                fetchTasks()
            })
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [supabase, user.id])

    const toggleLockInMode = async () => {
        const newMode = !lockInMode
        setLockInMode(newMode)

        if (newMode) {
            try {
                await document.documentElement.requestFullscreen()
            } catch (e) {
                console.error("Fullscreen failed", e)
            }
        } else {
            try {
                if (document.fullscreenElement) {
                    await document.exitFullscreen()
                }
            } catch (e) {
                console.error("Exit fullscreen failed", e)
            }
        }
    }

    // Handle ESC key to exit lock mode cleanly if user forces exit
    useEffect(() => {
        const handleFullscreenChange = () => {
            if (!document.fullscreenElement && lockInMode) {
                setLockInMode(false)
            }
        }
        document.addEventListener('fullscreenchange', handleFullscreenChange)
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }, [lockInMode])

    const addTask = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newTask.trim()) return

        const title = newTask
        setNewTask('') // Optimistic clear

        const { error } = await supabase.from('tasks').insert({
            title,
            user_id: user.id,
            due_date: new Date().toISOString().split('T')[0]
        })

        if (error) {
            console.error(error)
            setNewTask(title) // Restore if error
        }
    }

    const toggleTask = async (task: Task) => {
        // Optimistic update
        const updated = tasks.map(t => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t)
        setTasks(updated)

        await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', task.id)
    }

    const deleteTask = async (id: string) => {
        // Optimistic delete
        setTasks(tasks.filter(t => t.id !== id))
        await supabase.from('tasks').delete().eq('id', id)
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        location.reload()
    }

    const totalTasks = tasks.length
    const completedTasks = tasks.filter(t => t.is_completed).length
    const progress = totalTasks === 0 ? 0 : (completedTasks / totalTasks) * 100

    const visibleTasks = tasks.filter(t => lockInMode ? !t.is_completed : true)

    // Immersive Lock In View
    if (lockInMode) {
        return (
            <div
                className="fixed inset-0 z-50 w-full h-full bg-black flex flex-col items-center justify-center p-8 transition-all duration-1000"
                style={{
                    backgroundImage: `url('/study-bg.png')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                }}
            >
                <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />

                <div className="relative z-10 w-full max-w-3xl space-y-10 animate-in fade-in zoom-in-95 duration-1000">
                    <div className="text-center space-y-4">
                        <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-white/50 drop-shadow-[0_0_30px_rgba(255,255,255,0.3)]">
                            LOCKED IN
                        </h1>
                        <p className="text-xl text-cyan-200/80 font-mono tracking-widest uppercase">
                            Focus Protocol Active
                        </p>
                    </div>

                    <div className="space-y-6">
                        <form onSubmit={addTask} className="relative group max-w-xl mx-auto">
                            <input
                                type="text"
                                value={newTask}
                                onChange={(e) => setNewTask(e.target.value)}
                                placeholder="Add new objective..."
                                className="w-full px-8 py-6 bg-black/40 border border-cyan-500/30 rounded-full focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 focus:outline-none transition-all placeholder:text-cyan-200/20 text-white text-2xl font-light text-center"
                                autoFocus
                            />
                        </form>

                        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                            {visibleTasks.length === 0 ? (
                                <div className="text-center py-10 opacity-50">
                                    <Check className="w-16 h-16 mx-auto mb-4 text-cyan-400" />
                                    <p className="text-2xl font-light text-cyan-100">ALL OBJECTIVES CLEAR</p>
                                </div>
                            ) : (
                                visibleTasks.map(task => (
                                    <div
                                        key={task.id}
                                        className="group flex items-center gap-4 bg-black/40 hover:bg-black/60 border border-cyan-900/30 hover:border-cyan-500/50 p-6 rounded-2xl transition-all cursor-pointer backdrop-blur-md"
                                        onClick={() => toggleTask(task)}
                                    >
                                        <div className="w-6 h-6 rounded-full border-2 border-cyan-500/50 group-hover:bg-cyan-500/20 transition-all shrink-0" />
                                        <span className="text-2xl font-light text-white group-hover:text-cyan-200 transition-colors flex-1">{task.title}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="text-center pt-10">
                        <button
                            onClick={toggleLockInMode}
                            className="group flex items-center gap-3 px-8 py-4 rounded-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500 text-red-200 uppercase tracking-widest text-sm font-bold transition-all mx-auto"
                        >
                            <StopCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                            Disengage Protocol
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    // Standard View
    return (
        <div className="w-full max-w-2xl mx-auto p-4 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-100 flex items-center gap-2 select-none">
                    LOCK<span className="text-white">IN</span>
                </h1>
                <button onClick={handleLogout} className="text-muted-foreground/50 hover:text-white transition-colors" title="Logout">
                    <LogOut size={20} />
                </button>
            </div>

            {/* Progress Bar - Cyberpunk Style */}
            <div className="relative w-full h-1 bg-secondary/30 rounded-full overflow-hidden">
                {/* Glow effect under the bar */}
                <div
                    className="absolute top-0 left-0 h-full bg-primary box-shadow-[0_0_20px_var(--primary)] transition-all duration-700 ease-out"
                    style={{ width: `${progress}%` }}
                />
                {/* Actual bar */}
                <div
                    className="h-full bg-primary transition-all duration-700 ease-out relative z-10"
                    style={{ width: `${progress}%` }}
                />
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between">
                <div className="text-xs tracking-widest uppercase text-muted-foreground font-semibold">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </div>
                <button
                    onClick={toggleLockInMode}
                    className={cn(
                        "flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all border",
                        lockInMode
                            ? "bg-primary text-black border-primary shadow-[0_0_15px_var(--primary)]"
                            : "bg-transparent text-muted-foreground border-border hover:border-primary hover:text-primary"
                    )}
                >
                    {lockInMode ? <StopCircle size={14} /> : <PlayCircle size={14} />}
                    {lockInMode ? "Focus Mode" : "Lock In"}
                </button>
            </div>

            {/* Input */}
            <form onSubmit={addTask} className="relative group mt-8">
                <input
                    type="text"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Initialize task..."
                    className="w-full px-6 py-5 bg-card/30 border border-white/5 rounded-2xl focus:border-primary/50 focus:ring-1 focus:ring-primary/50 focus:outline-none transition-all placeholder:text-muted-foreground/30 text-foreground text-xl font-medium"
                    autoFocus
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-focus-within:opacity-100 transition-opacity flex items-center gap-2 pointer-events-none">
                    <span className="text-[10px] uppercase text-muted-foreground bg-white/5 px-2 py-1 rounded">Press Enter</span>
                </div>
            </form>

            {/* Task List */}
            <div className="space-y-3 min-h-[300px]">
                {isLoading ? (
                    <div className="text-center text-muted-foreground/50 py-10 animate-pulse text-sm uppercase tracking-widest">Syncing connection...</div>
                ) : visibleTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 opacity-30 text-muted-foreground transition-all">
                        {lockInMode ? <p className="text-2xl font-light">ALL CLEAR</p> : <p className="text-sm uppercase tracking-widest">No tasks initialized</p>}
                    </div>
                ) : (
                    visibleTasks.map(task => (
                        <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
                    ))
                )}
            </div>
        </div>
    )
}

function TaskItem({ task, onToggle, onDelete }: { task: Task, onToggle: (t: Task) => void, onDelete: (id: string) => void }) {
    const [isEditing, setIsEditing] = useState(false)
    const [title, setTitle] = useState(task.title)
    const supabase = createClient()

    const handleSave = async () => {
        setIsEditing(false)
        if (title.trim() !== task.title) {
            await supabase.from('tasks').update({ title }).eq('id', task.id)
        }
    }

    return (
        <div
            className={cn(
                "group flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                task.is_completed
                    ? "bg-transparent border-transparent opacity-40 hover:opacity-70"
                    : "bg-card/40 border-white/5 hover:border-primary/30 hover:bg-card/60 hover:shadow-[0_0_30px_-15px_rgba(0,0,0,0.5)]"
            )}
        >
            <div className="flex items-center gap-4 flex-1 min-w-0">
                <button
                    onClick={() => onToggle(task)}
                    className={cn(
                        "w-5 h-5 rounded border flex items-center justify-center transition-all",
                        task.is_completed
                            ? "bg-primary border-primary text-black"
                            : "border-muted-foreground/30 hover:border-primary group-hover:border-primary/50"
                    )}
                >
                    {task.is_completed && <Check size={14} strokeWidth={4} />}
                </button>

                {isEditing ? (
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                        autoFocus
                        className="bg-transparent border-none outline-none text-foreground w-full p-0 text-lg font-medium"
                    />
                ) : (
                    <span
                        onDoubleClick={() => setIsEditing(true)}
                        className={cn(
                            "truncate select-none cursor-text transition-all text-lg font-medium",
                            task.is_completed ? "line-through text-muted-foreground decoration-primary/50" : "text-foreground"
                        )}
                    >
                        {title}
                    </span>
                )}
            </div>

            <button
                onClick={() => onDelete(task.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 transition-all p-2 hover:bg-red-500/10 rounded-lg"
            >
                <Trash2 size={18} />
            </button>
        </div>
    )
}
