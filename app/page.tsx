'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Flame, Activity, MessageSquare, ArrowRight, Plus } from 'lucide-react'
import { createClient } from '@/app/utils/supabase/client'

export default function Home() {
  const router = useRouter()

  // Se l'utente è già loggato, portalo direttamente alla dashboard
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) router.replace('/diario')
    })
  }, [router])

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
      {/* Landing page pubblica */}
      <div className="w-full max-w-2xl bg-slate-800 p-8 rounded-3xl border border-slate-700 shadow-2xl text-center space-y-8 max-h-[90vh] overflow-y-auto">
        <div className="space-y-3">
          <div className="inline-flex p-4 bg-emerald-500/10 rounded-2xl text-emerald-400 mb-2">
            <Flame className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-slate-100 mb-2">
            Diario Alimentare AI
          </h1>
          <p className="text-lg text-slate-300 leading-relaxed">
            Monitora i tuoi pasti, le calorie e i macronutrienti con l'aiuto dell'intelligenza artificiale. <br />
            Raggiungi i tuoi obiettivi di peso passo dopo passo.
          </p>
        </div>

        {/* Funzionalità */}
        <div className="grid md:grid-cols-3 gap-4">
          <Feature icon={<Flame className="w-5 h-5 text-amber-500" />} title="Pasti giornalieri" desc="Registra colazione, pranzo, cena e spuntini." />
          <Feature icon={<MessageSquare className="w-5 h-5 text-emerald-500" />} title="Chat AI" desc="Chiedi all'AI consigli nutrizionali in tempo reale." />
          <Feature icon={<Activity className="w-5 h-5 text-sky-500" />} title="Peso e storico" desc="Tieni traccia del tuo peso e dei progressi nel tempo." />
        </div>

        {/* Call to action */}
        <div className="space-y-3 max-w-sm mx-auto">
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-4 rounded-2xl text-base transition shadow-lg w-full"
          >
            <ArrowRight className="w-5 h-5" /> Accedi al tuo Diario
          </Link>
          <Link
            href="/registrati"
            className="flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-emerald-400 font-semibold py-4 rounded-2xl text-base transition w-full"
          >
            <Plus className="w-5 h-5" /> Crea un nuovo account
          </Link>
          <Link
            href="/password-dimenticata"
            className="text-xs text-slate-400 hover:text-rose-400 font-medium underline-offset-2 hover:underline"
          >
            Password dimenticata?
          </Link>
        </div>

        {/* Come funziona */}
        <div className="space-y-4 text-left px-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider text-center mb-4">Come funziona</h3>
          <div className="grid gap-4">
            <Step number={1} title="Crea l'account" desc="Registrati con email e password (minimo 10 caratteri)." />
            <Step number={2} title="Configura il profilo" desc="Inserisci età, sesso, altezza, peso e obiettivo." />
            <Step number={3} title="Registra i pasti" desc="Aggiungi ogni pasto e l'AI ti aiuta a stimare calorie e macro." />
            <Step number={4} title="Raggiungi l'obiettivo" desc="Monitora i progressi giorno dopo giorno nella dashboard." />
          </div>
        </div>

        <p className="text-[10px] text-slate-500 mt-8">
          Diario Alimentare AI &mdash; Il tuo assistente nutrizionale personale.
        </p>
      </div>
    </main>
  )
}

function Feature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="bg-slate-700 p-4 rounded-xl border border-slate-600/50 space-y-2">
      <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-400">
        {icon}
      </div>
      <h4 className="font-bold text-sm text-slate-100">{title}</h4>
      <p className="text-xs text-slate-400 leading-tight">{desc}</p>
    </div>
  )
}

function Step({ number, title, desc }: { number: number, title: string, desc: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
        {number}
      </div>
      <div className="text-left">
        <h4 className="font-bold text-sm text-slate-100">{title}</h4>
        <p className="text-xs text-slate-400 leading-tight">{desc}</p>
      </div>
    </div>
  )
}