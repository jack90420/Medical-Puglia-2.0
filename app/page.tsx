'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Flame, Activity, MessageSquare, ArrowRight, Plus, Sparkles, HeartPulse, ShieldCheck } from 'lucide-react'
import { createClient } from '@/app/utils/supabase/client'

export default function Home() {
  const router = useRouter()
  const [avatarMsg, setAvatarMsg] = useState("Ciao! Sono NutriBot, il tuo assistente virtuale. Pronto a rimetterti in forma con l'AI?")
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) router.replace('/diario')
    })
  }, [router])

  const phrases = [
    "Dimmi cosa hai mangiato oggi e io calcolo tutto!",
    "Vuoi perdere peso o aumentare massa? Ti aiuto io!",
    "Ogni pasto registrato è un passo verso il tuo obiettivo.",
    "Hai configurato la tua chiave AI nelle impostazioni?"
  ]

  function handleAvatarClick() {
    setAnimating(true)
    const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)]
    setAvatarMsg(randomPhrase)
    setTimeout(() => setAnimating(false), 500)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-slate-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Elementi decorativi di sfondo */}
      <div className="absolute top-10 left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-3xl bg-slate-900/80 backdrop-blur-xl p-8 md:p-12 rounded-3xl border border-slate-700/80 shadow-2xl text-center space-y-8 relative z-10">

        {/* AVATAR INTERATTIVO NUTRIBOT */}
        <div className="flex flex-col items-center space-y-3">
          <div
            onClick={handleAvatarClick}
            className={`relative cursor-pointer group transition-transform duration-300 hover:scale-105 ${animating ? 'animate-bounce' : ''}`}
            title="Clicca per parlare con NutriBot!"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-3xl blur opacity-75 group-hover:opacity-100 transition duration-300 animate-pulse" />
            <div className="relative w-24 h-24 bg-slate-800 border-2 border-emerald-500/50 rounded-3xl flex items-center justify-center shadow-inner overflow-hidden">
              <div className="absolute inset-0 bg-emerald-500/10 flex items-center justify-center">
                <Flame className="w-12 h-12 text-emerald-400 animate-pulse" />
              </div>
              <div className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-500 border-2 border-slate-900 rounded-full" />
            </div>
          </div>
          <div className="bg-slate-800/90 border border-slate-700 px-4 py-2.5 rounded-2xl shadow-lg max-w-md relative">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-800 border-l border-t border-slate-700 rotate-45" />
            <p className="text-xs md:text-sm text-emerald-300 font-medium flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-400" /> {avatarMsg}
            </p>
          </div>
          <span className="text-[10px] text-slate-400 italic">Clicca su NutriBot per un consiglio al volo!</span>
        </div>

        {/* HERO TITLE */}
        <div className="space-y-3">
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">
            Il tuo <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-sky-400">Diario Alimentare AI</span>
          </h1>
          <p className="text-base md:text-lg text-slate-300 max-w-xl mx-auto leading-relaxed">
            Monitora pasti, calorie e macronutrienti con l&apos;intelligenza artificiale avanzata. Raggiungi i tuoi obiettivi di forma fisica senza stress.
          </p>
        </div>

        {/* CARDS FUNZIONALITA */}
        <div className="grid md:grid-cols-3 gap-4">
          <Feature icon={<Flame className="w-5 h-5 text-amber-400" />} title="Analisi Pasti AI" desc="Scrivi o detta cosa mangi: l'AI calcola macro e calorie in un attimo." />
          <Feature icon={<MessageSquare className="w-5 h-5 text-emerald-400" />} title="Chat Nutrizionale" desc="Consigli personalizzati 24/7 basati sul tuo profilo metabolico." />
          <Feature icon={<Activity className="w-5 h-5 text-sky-400" />} title="Storico & Progressi" desc="Monitora l'andamento del peso e chiudi le tue giornate con facilità." />
        </div>

        {/* CTA BUTTONS */}
        <div className="space-y-3 max-w-sm mx-auto pt-2">
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-4 rounded-2xl text-base transition shadow-xl shadow-emerald-950/50 w-full"
          >
            <ArrowRight className="w-5 h-5" /> Accedi al tuo Diario
          </Link>
          <Link
            href="/registrati"
            className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-emerald-400 font-bold py-4 rounded-2xl text-base transition w-full shadow-md"
          >
            <Plus className="w-5 h-5" /> Crea un nuovo account
          </Link>
          <Link
            href="/password-dimenticata"
            className="text-xs text-slate-400 hover:text-rose-400 font-medium inline-block pt-1 transition"
          >
            Password dimenticata?
          </Link>
        </div>

        {/* FOOTER BADGES */}
        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-400" /> Cifratura AES-256</span>
          <span className="flex items-center gap-1.5"><HeartPulse className="w-4 h-4 text-rose-400" /> Supporto Medico Integrato</span>
          <span className="flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-400" /> Powered by AI</span>
        </div>
      </div>
    </main>
  )
}

function Feature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="bg-slate-800/60 hover:bg-slate-800 p-5 rounded-2xl border border-slate-700/60 transition-all duration-300 space-y-2 text-left group">
      <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition duration-300">
        {icon}
      </div>
      <h4 className="font-bold text-sm text-slate-100">{title}</h4>
      <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
    </div>
  )
}
