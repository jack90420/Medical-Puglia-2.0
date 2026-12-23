'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { Flame, Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react'
import Link from 'next/link'

export default function PasswordDimenticataPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('error')) {
      setError('Il link di recupero non è valido o è scaduto. Richiedi un nuovo link.')
    }
  }, [])

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const callbackUrl = new URL(
        '/auth/callback',
        typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL || 'https://medical-puglia-app.vercel.app'),
      )
      callbackUrl.searchParams.set('next', '/reimposta-password')

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: callbackUrl.toString(),
      })

      if (resetError) {
        setError(resetError.message)
        return
      }

      setSuccess('Se l\'email esiste nel nostro sistema, riceverai a breve un link per reimpostare la password.')
    } catch {
      setError('Impossibile inviare il link. Controlla la connessione e riprova.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-rose-500/10 rounded-2xl text-rose-400">
            <Flame className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black">Recupera Password</h1>
          <p className="text-xs text-slate-400">Inserisci la tua email per ricevere il link di reset</p>
        </div>

        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <p className="text-sm font-medium">Email inviata</p>
            </div>
            <p className="text-xs text-slate-300">{success}</p>
            <p className="text-xs text-slate-500">Controlla anche la cartella spam.</p>
          </div>
        )}

        {!success && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="text-xs text-slate-400">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="nome@esempio.it"
                className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {error && <p className="text-xs text-rose-400 bg-rose-500/10 p-3 rounded-xl flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-3 rounded-xl text-sm transition shadow"
            >
              {loading ? 'Invio in corso...' : 'Invia Link di Reset'}
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-slate-700">
          <Link href="/login" className="text-xs text-slate-400 hover:text-emerald-400 font-semibold flex items-center justify-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Torna al Login
          </Link>
        </div>
      </div>
    </main>
  )
}
