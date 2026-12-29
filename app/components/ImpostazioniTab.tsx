'use client'

import { useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { Key, CheckCircle, ExternalLink, ShieldCheck, Sparkles, LogIn, Lock, HelpCircle, ArrowRight, Check, Activity, AlertCircle } from 'lucide-react'

export default function ImpostazioniTab({ profilo, onProfiloUpdated }: { profilo: any, onProfiloUpdated: () => void }) {
  const [selectedProvider, setSelectedProvider] = useState<'openrouter' | 'anthropic' | 'openai' | 'nvidia'>('openrouter')
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [modelInput, setModelInput] = useState(profilo?.modello_preferito || 'anthropic/claude-3.5-sonnet')
  const [apiSaved, setApiSaved] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [testing, setTesting] = useState(false)
  const supabase = createClient()

  const providerGuides: Record<string, { nome: string, desc: string, steps: string[], placeholder: string, link: string, defaultModel: string }> = {
    openrouter: {
      nome: 'OpenRouter (Multi-Modello)',
      desc: 'Accedi a Claude, GPT, Llama e Mistral con un unico account e un portafoglio token unificato.',
      steps: [
        'Vai su openrouter.ai/keys per creare la tua chiave.',
        'Copia la chiave generata (inizia con sk-or-v1-).',
        'Incolla la chiave qui sotto e clicca su Salva o Testa.'
      ],
      placeholder: 'sk-or-v1-...',
      link: 'https://openrouter.ai/keys',
      defaultModel: 'anthropic/claude-3.5-sonnet'
    },
    anthropic: {
      nome: 'Anthropic Claude (Diretta)',
      desc: 'Usa direttamente la tua chiave API ufficiale Anthropic per i modelli Claude 3.5 Sonnet e Opus.',
      steps: [
        'Accedi a console.anthropic.com nella sezione API Keys.',
        'Genera una nuova chiave segreta.',
        'Incolla la chiave e imposta il modello.'
      ],
      placeholder: 'sk-ant-api03-...',
      link: 'https://console.anthropic.com',
      defaultModel: 'claude-3-5-sonnet-20241022'
    },
    openai: {
      nome: 'OpenAI GPT-4o',
      desc: 'Collega la tua chiave ufficiale OpenAI per utilizzare GPT-4o e GPT-4 Turbo.',
      steps: [
        'Accedi a platform.openai.com nella sezione API Keys.',
        'Crea una nuova chiave API.',
        'Incolla la chiave e imposta il modello gpt-4o.'
      ],
      placeholder: 'sk-proj-...',
      link: 'https://platform.openai.com/api-keys',
      defaultModel: 'gpt-4o'
    },
    nvidia: {
      nome: 'NVIDIA NIM (LLM Cloud)',
      desc: 'Sperimenta i modelli accelerati NVIDIA NIM inserendo la tua chiave API.',
      steps: [
        'Accedi al portale build.nvidia.com.',
        'Seleziona un modello ed estrai la tua API Key.',
        'Incolla la chiave e inserisci il nome del modello.'
      ],
      placeholder: 'nvapi-...',
      link: 'https://build.nvidia.com',
      defaultModel: 'meta/llama-3.3-70b-instruct'
    }
  }

  async function handleTestConnection(e: React.FormEvent) {
    e.preventDefault()
    if (!apiKeyInput.trim()) {
      alert('Inserisci prima una chiave API da testare.')
      return
    }

    setTesting(true)
    setTestResult(null)

    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test',
          provider: selectedProvider,
          apiKey: apiKeyInput,
          modelloPreferito: modelInput
        })
      })
      const data = await res.json()
      setTestResult({
        success: data.success,
        message: data.message || (data.success ? 'Connessione stabilita con successo!' : 'Test fallito.')
      })
    } catch (err: any) {
      setTestResult({ success: false, message: `Errore di rete: ${err.message}` })
    }
    setTesting(false)
  }

  async function handleSaveToken(e: React.FormEvent) {
    e.preventDefault()
    if (!apiKeyInput.trim()) return

    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save',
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
      alert('Errore durante il salvataggio della chiave API nel database.')
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-6">
        <div>
          <h2 className="text-lg font-black text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" /> Configurazione Sicura & Test Token AI
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            I token vengono cifrati con AES-256 e salvati permanentemente nel database Supabase associato al tuo profilo utente.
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
                setModelInput(prov.defaultModel)
                setTestResult(null)
              }}
              className={`p-3 rounded-xl text-xs font-bold border transition flex flex-col items-center text-center gap-1.5 ${selectedProvider === key ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg' : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-700'}`}
            >
              <Key className="w-4 h-4" />
              <span>{prov.nome.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Pannello Guida e Test */}
        <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-400" /> {providerGuides[selectedProvider].nome}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{providerGuides[selectedProvider].desc}</p>
            </div>
            <a
              href={providerGuides[selectedProvider].link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-medium bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 whitespace-nowrap"
            >
              Ottieni Chiave <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Steps */}
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <p className="text-xs font-bold text-slate-300">Istruzioni:</p>
            <div className="space-y-1.5">
              {providerGuides[selectedProvider].steps.map((st, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-slate-300 bg-slate-800/50 p-2 rounded-lg">
                  <span className="bg-emerald-500 text-slate-950 font-bold px-1.5 py-0.5 rounded text-[10px]">{i + 1}</span>
                  <span>{st}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Form Inserimento e Test */}
          <form onSubmit={handleSaveToken} className="space-y-3 pt-3 border-t border-slate-800">
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Chiave API Personale</label>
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
              <label className="text-xs text-slate-300 font-bold block mb-1">Modello</label>
              <input
                type="text"
                value={modelInput}
                onChange={e => setModelInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Pulsanti Azione e Test */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing || !apiKeyInput.trim()}
                className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs transition shadow flex items-center justify-center gap-2"
              >
                <Activity className="w-4 h-4" /> {testing ? 'Test in corso...' : 'Testa Connessione'}
              </button>

              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-xs transition shadow flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" /> Salva e Cifra Token
              </button>
            </div>
          </form>

          {/* Risultato Test */}
          {testResult && (
            <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${testResult.success ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'}`}>
              {testResult.success ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{testResult.message}</span>
            </div>
          )}

          {apiSaved && (
            <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs p-3 rounded-xl text-center font-bold flex items-center justify-center gap-2 animate-pulse">
              <CheckCircle className="w-4 h-4" /> Token salvato e persistito nel database con successo!
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
