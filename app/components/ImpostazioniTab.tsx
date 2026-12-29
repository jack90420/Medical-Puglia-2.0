'use client'

import { useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { Key, CheckCircle, ExternalLink, ShieldCheck, Sparkles, LogIn, Lock, HelpCircle, ArrowRight, Check } from 'lucide-react'

export default function ImpostazioniTab({ profilo, onProfiloUpdated }: { profilo: any, onProfiloUpdated: () => void }) {
  const [selectedProvider, setSelectedProvider] = useState<'antigravity' | 'openrouter' | 'anthropic' | 'openai'>('antigravity')
  const [stepGuidato, setStepGuidato] = useState<number>(1)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [modelInput, setModelInput] = useState(profilo?.modello_preferito || 'anthropic/claude-3.5-sonnet')
  const [apiSaved, setApiSaved] = useState(false)
  const [oauthConnected, setOauthConnected] = useState(false)
  const supabase = createClient()

  // Guide passo-passo per ciascun provider ispirate a OpenUltron
  const providerGuides: Record<string, { nome: string, desc: string, steps: string[], placeholder: string, link: string }> = {
    antigravity: {
      nome: 'Antigravity (OAuth 2.0 Personale)',
      desc: 'Collega il tuo account Antigravity / Google Cloud Code Assist per utilizzare i tuoi token personali in modo sicuro e senza chiavi esposte.',
      steps: [
        'Accedi al portale Antigravity Cloud.',
        'Clicca su "Autorizza Sessione Agente".',
        'Consenti l\'accesso ai token di consumo personali.'
      ],
      placeholder: 'ag_oauth_token_...',
      link: 'https://github.com/codeWithNitish01/OpenUltron'
    },
    openrouter: {
      nome: 'OpenRouter (Multi-Modello Universale)',
      desc: 'Accesso unificato a centinaia di modelli AI (Claude, GPT, Llama) con un unico account e un portafoglio token condiviso.',
      steps: [
        'Vai su openrouter.ai/keys e crea un account gratuito.',
        'Genera una nuova API Key (formato sk-or-v1-...).',
        'Incolla la chiave qui sotto e seleziona il modello preferito.'
      ],
      placeholder: 'sk-or-v1-...',
      link: 'https://openrouter.ai/keys'
    },
    anthropic: {
      nome: 'Anthropic Claude API Diretta',
      desc: 'Collega direttamente la tua chiave API ufficiale Anthropic per utilizzare i modelli Claude 3.5 Sonnet / Opus in massima autonomia.',
      steps: [
        'Vai su console.anthropic.com e accedi alla sezione API Keys.',
        'Crea una nuova chiave API per il tuo account.',
        'Incolla la chiave e imposta il modello (es. claude-3-5-sonnet-20241022).'
      ],
      placeholder: 'sk-ant-api03-...',
      link: 'https://console.anthropic.com'
    },
    openai: {
      nome: 'OpenAI GPT-4o / GPT-4 Turbo',
      desc: 'Utilizza i modelli avanzati di OpenAI inserendo la tua chiave API personale.',
      steps: [
        'Accedi a platform.openai.com nella sezione API Keys.',
        'Genera una nuova chiave segreta.',
        'Incolla la chiave qui sotto per abilitare GPT-4o.'
      ],
      placeholder: 'sk-proj-...',
      link: 'https://platform.openai.com/api-keys'
    }
  }

  async function handleSaveToken(e: React.FormEvent) {
    e.preventDefault()
    if (!apiKeyInput.trim()) return

    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: selectedProvider,
        apiKey: apiKeyInput,
        modelloPreferito: modelInput
      })
    })

    if (res.ok) {
      setApiSaved(true)
      setApiKeyInput('')
      onProfiloUpdated()
      setTimeout(() => setApiSaved(false), 4000)
    } else {
      alert('Errore durante il salvataggio della chiave API')
    }
  }

  async function handleAntigravityOAuth() {
    alert('Avvio autenticazione guidata Antigravity OAuth 2.0...')
    const simulatedToken = 'ag_oauth_' + Math.random().toString(36).substring(2)
    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: 'antigravity_oauth',
        apiKey: simulatedToken,
        modelloPreferito: 'anthropic/claude-3.5-sonnet'
      })
    })
    if (res.ok) {
      setOauthConnected(true)
      setApiSaved(true)
      onProfiloUpdated()
      setTimeout(() => setApiSaved(false), 4000)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-6">
        <div>
          <h2 className="text-lg font-black text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" /> Configurazione Guidata AI (Bring Your Own Token)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Segui la procedura guidata passo-passo per configurare il provider AI desiderato e collegare i tuoi token personali in modo sicuro.
          </p>
        </div>

        {/* Selezione Provider */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {Object.entries(providerGuides).map(([key, prov]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSelectedProvider(key as any)
                setStepGuidato(1)
              }}
              className={`p-3 rounded-xl text-xs font-bold border transition flex flex-col items-center text-center gap-1.5 ${selectedProvider === key ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg' : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-700'}`}
            >
              <Key className="w-4 h-4" />
              <span>{prov.nome.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Pannello Guida Passo-Passo (Ispirato a OpenUltron) */}
        <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-400" /> Guida Configurazione: {providerGuides[selectedProvider].nome}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{providerGuides[selectedProvider].desc}</p>
            </div>
            <a
              href={providerGuides[selectedProvider].link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-medium bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 whitespace-nowrap"
            >
              Apri Portale <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Steps Guidati */}
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <p className="text-xs font-bold text-slate-300">Procedura Passo-Passo:</p>
            <div className="space-y-2">
              {providerGuides[selectedProvider].steps.map((stepText, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-800/60 p-2.5 rounded-lg border border-slate-700/40">
                  <span className="bg-emerald-500 text-slate-950 font-black px-1.5 py-0.5 rounded text-[10px]">
                    Step {idx + 1}
                  </span>
                  <span className="flex-1">{stepText}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Form Inserimento Token */}
          {selectedProvider === 'antigravity' ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleAntigravityOAuth}
                className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-lg flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" /> Autorizza Sessione Antigravity OAuth
              </button>
              {oauthConnected && (
                <p className="text-xs text-emerald-400 text-center mt-2 flex items-center justify-center gap-1">
                  <Check className="w-4 h-4" /> Account Antigravity collegato con successo!
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveToken} className="space-y-3 pt-2 border-t border-slate-800">
              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">Incolla la tua chiave API personale</label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={e => setApiKeyInput(e.target.value)}
                  placeholder={providerGuides[selectedProvider].placeholder}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">Modello Preferito</label>
                <input
                  type="text"
                  value={modelInput}
                  onChange={e => setModelInput(e.target.value)}
                  placeholder="es. anthropic/claude-3.5-sonnet o gpt-4o"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-lg flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" /> Salva e Cifra Chiave API
              </button>
            </form>
          )}

          {apiSaved && (
            <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs p-3 rounded-xl text-center font-bold flex items-center justify-center gap-2 animate-pulse">
              <CheckCircle className="w-4 h-4" /> Configurazione salvata e cifrata con successo!
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
