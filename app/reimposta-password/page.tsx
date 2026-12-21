'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Flame, Eye, EyeOff, CheckCircle2, ArrowRight, AlertCircle } from 'lucide-react'
import Link from 'next/link'

export default function ReimpostaPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [checking, setChecking] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const hasRecoveryContext = new URLSearchParams(window.location.search).get('recovery') === '1'
    let recoveryDetected = false

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        recoveryDetected = true
        setReady(true)
        setChecking(false)
      }
    })

    supabase.auth.getUser()
      .then(({ data: { user }, error: userError }) => {
        if (user && (hasRecoveryContext || recoveryDetected)) setReady(true)
        if (userError) setError('Non è stato possibile verificare il link. Richiedi un nuovo link di recupero.')
      })
      .catch(() => {
        setError('Non è stato possibile verificare il link. Richiedi un nuovo link di recupero.')
      })
      .finally(() => setChecking(false))

    return () => sub.subscription.unsubscribe()
  }, [supabase])

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (password.length < 10) {
      setError('La password deve essere di almeno 10 caratteri.')
      return
    }
    if (password !== confirmPassword) {
      setError('Le password non coincidono.')
      return
    }

    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      await supabase.auth.signOut()
    } catch {
      setError('Impossibile aggiornare la password. Controlla la connessione e riprova.')
      return
    } finally {
      setLoading(false)
    }

    setSuccess('Password aggiornata con successo! Verrai reindirizzato al login tra poco.')
    setTimeout(() => {
      router.push('/login')
      router.refresh()
    }, 1500)
  }

  if (checking) {
    return (
      <main className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4">
        <p className="text-sm text-slate-400 animate-pulse">Verifica del link in corso...</p>
      </main>
    )
  }

  if (!ready) {
    return (
      <main className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-sm bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-4 text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <h1 className="text-xl font-black">Link non valido o scaduto</h1>
          <p className="text-sm text-slate-400">
            Richiedi un nuovo link per impostare la password.
          </p>
          <Link
            href="/password-dimenticata"
            className="block w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-3 rounded-xl text-sm transition"
          >
            Richiedi un nuovo link
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-emerald-500/10 rounded-2xl text-emerald-400">
            <Flame className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black">Nuova Password</h1>
          <p className="text-xs text-slate-400">Scegli una password sicura (min. 10 caratteri)</p>
        </div>

        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <p className="text-sm font-medium">Completato</p>
            </div>
            <p className="text-xs text-slate-300">{success}</p>
          </div>
        )}

        {!success && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="text-xs text-slate-400">Nuova Password</label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 pr-10 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400">Conferma Password</label>
              <div className="relative mt-1">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 pr-10 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-rose-400 bg-rose-500/10 p-3 rounded-xl">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl text-sm transition shadow flex items-center justify-center gap-2"
            >
              {loading ? 'Salvataggio...' : 'Salva Nuova Password'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </main>
  )
}