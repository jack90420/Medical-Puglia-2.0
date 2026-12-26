'use client'

import { useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { Key, CheckCircle, ExternalLink, ShieldCheck, Sparkles, HelpCircle } from 'lucide-react'

export default function ImpostazioniTab({ profilo, onProfiloUpdated }: { profilo: any, onProfiloUpdated: () => void }) {
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [modelInput, setModelInput] = useState(profilo?.modello_preferito || 'antygravity/claude-5')
  const [provider, setProvider] = useState<'antigravity' | 'openrouter'>('antigravity')
  const [apiSaved, setApiSaved] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const supabase = createClient()

  async function handleSaveApiKey(e: React.FormEvent) {
    e.preventDefault()
    if (!profilo || !apiKeyInput) return

    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profilo_id: profilo.id, provider, api_key: apiKeyInput, modello_preferito: modelInput })
    })
    if (res.ok) {
      setApiSaved(true)
      setApiKeyInput('')
      setTimeout(() => setApiSaved(false), 3000)
      onProfiloUpdated()
    } else {
      alert('Errore durante il salvataggio della chiave.')
    }
  }

  async function handleTestConnection() {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'ciao, test connessione', data_corrente: new Date().toISOString().split('T')[0] })
      })
      const data = await res.json()
      if (res.ok) {
        setTestResult('✅ Connessione riuscita! L\'AI di HappyDoctor ha risposto correttamente.')
      } else {
        setTestResult(`❌ Errore: ${data.error}`)
      }
    } catch (e: any) {
      setTestResult(`❌ Errore di rete: ${e.message}`)
    }
    setTesting(false)
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
            <Key className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-slate-100">Configurazione Token &amp; AI</h2>
            <p className="text-xs text-slate-400">Gestisci i token Antigravity e OpenRouter in sicurezza.</p>
          </div>
        </div>

        {/* Stato della connessione */}
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 flex items-center justify-between text-xs">
          <div>
            <p className="font-bold text-slate-200">Stato Motore AI</p>
            <p className="text-slate-400">
              {profilo?.has_custom_key ? '🔐 Chiave personale attiva e cifrata (AES-256)' : '⚡ Modalità standard attiva (Pronto all\'uso)'}
            </p>
          </div>
          <span className={`px-2.5 py-1 rounded-full font-semibold ${profilo?.has_custom_key ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-400'}`}>
            {profilo?.has_custom_key ? 'Personalizzato' : 'Standard'}
          </span>
        </div>

        {/* Selezione Provider */}
        <div className="space-y-3">
          <label className="text-xs text-slate-300 font-bold">Seleziona Provider AI</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => { setProvider('antigravity'); setModelInput('antygravity/claude-5'); }}
              className={`py-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-2 ${provider === 'antigravity' ? 'bg-amber-600 border-amber-500 text-white shadow-lg' : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-700'}`}
            >
              <Sparkles className="w-4 h-4" /> Antigravity AI
            </button>
            <button
              type="button"
              onClick={() => { setProvider('openrouter'); setModelInput('anthropic/claude-3.5-sonnet'); }}
              className={`py-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-2 ${provider === 'openrouter' ? 'bg-sky-600 border-sky-500 text-white shadow-lg' : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-700'}`}
            >
              <Key className="w-4 h-4" /> OpenRouter
            </button>
          </div>
        </div>

        {/* Form inserimento chiave */}
        <form onSubmit={handleSaveApiKey} className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs text-slate-300 font-bold">Inserisci Chiave API ({provider === 'antigravity' ? 'Antigravity' : 'OpenRouter'})</label>
              <a
                href={provider === 'antigravity' ? 'https://antigravity.google' : 'https://openrouter.ai/keys'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-medium"
              >
                Ottieni chiave <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={apiKeyInput}
              onChange={e => setApiKeyInput(e.target.value)}
              placeholder={provider === 'antigravity' ? 'Inserisci chiave Antigravity...' : 'sk-or-v1-...'}
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold">Modello Preferito</label>
            <select
              value={modelInput}
              onChange={e => setModelInput(e.target.value)}
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {provider === 'antigravity' ? (
                <>
                  <option value="antygravity/claude-5">Antygravity Claude 5 (Consigliato)</option>
                  <option value="antygravity/opus-5.5">Antygravity Opus 5.5</option>
                </>
              ) : (
                <>
                  <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet (OpenRouter)</option>
                  <option value="google/gemini-2.5-flash">Gemini 2.5 Flash</option>
                  <option value="openai/gpt-4o">GPT-4o</option>
                </>
              )}
            </select>
          </div>

          <button
            type="submit"
            className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-lg flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" /> Salva Chiave API Cifrata (AES-256)
          </button>
          {apiSaved && <p className="text-xs text-emerald-400 text-center font-medium flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> Chiave salvata e cifrata con successo nel database!</p>}
        </form>

        {/* Test Connessione */}
        <div className="pt-4 border-t border-slate-700 space-y-3">
          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold py-3 rounded-xl text-sm transition shadow flex items-center justify-center gap-2"
          >
            {testing ? 'Verifica in corso...' : '⚡ Test Connessione AI'}
          </button>
          {testResult && (
            <p className={`text-xs p-3.5 rounded-xl text-center font-medium ${testResult.startsWith('✅') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'}`}>
              {testResult}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
