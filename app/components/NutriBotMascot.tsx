'use client'

import { useState } from 'react'
import { Sparkles, Bot } from 'lucide-react'

export default function NutriBotMascot() {
  const [msg, setMsg] = useState("Ciao! Sono NutriBot, il tuo assistente clinico e nutrizionale. Cliccami per un consiglio!")
  const [bouncing, setBouncing] = useState(false)

  const tips = [
    "Ricorda di registrare ogni pasto per mantenere il controllo calorico!",
    "Puoi collegare la tua cartella Google Drive nella sezione Referti.",
    "Hai controllato i tuoi macro oggi? Obiettivo proteine a portata di mano!",
    "Inserisci la tua chiave Antigravity nelle impostazioni per sbloccare l'AI avanzata.",
    "Bevi almeno 2 litri d'acqua al giorno per rimanere idratato!"
  ]

  function handleClick() {
    setBouncing(true)
    const randomTip = tips[Math.floor(Math.random() * tips.length)]
    setMsg(randomTip)
    setTimeout(() => setBouncing(false), 600)
  }

  return (
    <div className="flex items-center gap-3 bg-gradient-to-r from-slate-800 to-slate-900 border border-emerald-500/30 p-3.5 rounded-2xl shadow-xl">
      <div
        onClick={handleClick}
        className={`relative cursor-pointer shrink-0 transition-transform duration-300 hover:scale-110 ${bouncing ? 'animate-bounce' : 'animate-pulse'}`}
        title="Clicca NutriBot!"
      >
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-400 to-sky-400 rounded-2xl blur opacity-70" />
        <div className="relative w-12 h-12 bg-slate-900 border border-emerald-500/50 rounded-2xl flex items-center justify-center text-emerald-400 shadow-inner">
          <Bot className="w-7 h-7" />
          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full animate-ping" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold text-emerald-400 tracking-wide uppercase">NutriBot AI</span>
          <Sparkles className="w-3 h-3 text-amber-400" />
        </div>
        <p className="text-xs text-slate-200 font-medium leading-tight mt-0.5">{msg}</p>
      </div>
    </div>
  )
}
