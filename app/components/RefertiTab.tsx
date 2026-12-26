'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import {
  FileText,
  ExternalLink,
  FolderOpen,
  Info,
  Sparkles,
  CheckCircle2,
  Trash2
} from 'lucide-react'

interface Referto {
  id: string
  created_at: string
  titolo: string
  tipo: string
  note: string | null
  url_documento: string | null
}

export default function RefertiTab({ profilo, onProfileUpdated }: { profilo: any, onProfileUpdated?: () => void }) {
  const [referti, setReferti] = useState<Referto[]>([])
  const [titolo, setTitolo] = useState('')
  const [tipo, setTipo] = useState('referto_medico')
  const [note, setNote] = useState('')
  const [link, setLink] = useState('')
  const [driveFolderInput, setDriveFolderInput] = useState(profilo?.google_drive_folder || '')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingFolder, setSavingFolder] = useState(false)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [aiSummary, setAiSummary] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    loadReferti()
  }, [])

  async function loadReferti() {
    if (!profilo?.id) return
    setLoading(true)
    const { data } = await supabase
      .from('referti')
      .select('*')
      .eq('profilo_id', profilo.id)
      .order('created_at', { ascending: false })
    setReferti((data as Referto[]) || [])
    setLoading(false)
  }

  async function handleSaveDriveFolder(e: React.FormEvent) {
    e.preventDefault()
    if (!profilo?.id) return
    setSavingFolder(true)
    const { error } = await supabase
      .from('profili')
      .update({ google_drive_folder: driveFolderInput })
      .eq('id', profilo.id)
    setSavingFolder(false)
    if (error) {
      alert(`Errore salvataggio cartella: ${error.message}`)
      return
    }
    alert('Link cartella Google Drive salvato con successo!')
    if (onProfileUpdated) onProfileUpdated()
  }

  async function handleSaveReferto(e: React.FormEvent) {
    e.preventDefault()
    if (!profilo?.id) return
    setSaving(true)

    const { error } = await supabase.from('referti').insert({
      profilo_id: profilo.id,
      titolo,
      tipo,
      note: note || null,
      url_documento: link || null
    })

    setSaving(false)
    if (error) {
      alert(`Errore salvataggio referto: ${error.message}`)
      return
    }
    setTitolo('')
    setNote('')
    setLink('')
    loadReferti()
  }

  async function handleGenerateAiSummary() {
    setSummaryLoading(true)
    setAiSummary(null)
    try {
      const refertiText = referti.map(r => `- ${r.titolo} (${r.tipo}): ${r.note || 'Nessuna nota'} [Link: ${r.url_documento || 'N/A'}]`).join('\n')
      const prompt = `Analizza i seguenti referti medici e documenti dell'utente e genera un riepilogo clinico strutturato con le azioni consigliate al momento:\n\nCartella Google Drive: ${driveFolderInput || 'Non specificata'}\n\nElenco Referti:\n${refertiText}`

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, data_corrente: new Date().toISOString().split('T')[0] })
      })
      const data = await res.json()
      if (data.success) {
        setAiSummary(data.message)
      } else {
        setAiSummary(`Errore generazione riepilogo: ${data.error}`)
      }
    } catch (e: any) {
      setAiSummary(`Errore di rete: ${e.message}`)
    }
    setSummaryLoading(false)
  }

  async function handleDeleteReferto(id: string) {
    if (!confirm('Eliminare questo referto?')) return
    await supabase.from('referti').delete().eq('id', id)
    loadReferti()
  }

  return (
    <div className="space-y-6">
      {/* Sezione Cartella Google Drive & Link Cloud */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4 shadow-xl">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-emerald-400" />
          <h2 className="font-bold text-lg text-slate-200">Cartella Google Drive &amp; Referti</h2>
        </div>
        <p className="text-xs text-slate-400">
          Collega la cartella condivisa di Google Drive contenente i tuoi referti. L&apos;AI potrà leggerli e sintetizzarli su richiesta.
        </p>

        <form onSubmit={handleSaveDriveFolder} className="space-y-3 bg-slate-900 p-4 rounded-xl border border-slate-700">
          <label className="text-xs text-slate-300 font-semibold flex items-center gap-1.5">
            <FolderOpen className="w-4 h-4 text-emerald-400" /> Link Cartella Google Drive (Condiviso)
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={driveFolderInput}
              onChange={e => setDriveFolderInput(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={savingFolder}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2 rounded-xl text-xs transition shrink-0"
            >
              {savingFolder ? 'Salvataggio...' : 'Salva Link'}
            </button>
          </div>
          <p className="text-[10px] text-slate-500 italic">Suggerimento: imposta i permessi della cartella su &quot;Chiunque abbia il link può visualizzare&quot;.</p>
        </form>

        {/* Pulsante Riepilogo AI Referti */}
        <div className="pt-2">
          <button
            onClick={handleGenerateAiSummary}
            disabled={summaryLoading}
            className="w-full bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-bold py-3 px-4 rounded-xl text-sm transition shadow-lg flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
            {summaryLoading ? 'Analisi referti in corso...' : 'Genera Riepilogo AI &amp; Azioni Consigliate'}
          </button>
        </div>

        {aiSummary && (
          <div className="bg-slate-900 border border-emerald-500/40 p-4 rounded-xl space-y-2 animate-fadeIn">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4" /> Riepilogo Clinico &amp; Azioni Consigliate dall&apos;AI
            </div>
            <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">{aiSummary}</p>
          </div>
        )}
      </div>

      {/* Form inserimento singolo referto */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4">
        <h3 className="font-bold text-sm text-slate-200">Aggiungi Singolo Referto</h3>
        <form onSubmit={handleSaveReferto} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Titolo</label>
            <input
              type="text"
              value={titolo}
              onChange={e => setTitolo(e.target.value)}
              placeholder="Es. Analisi sangue dicembre"
              required
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Tipo documento</label>
            <select
              value={tipo}
              onChange={e => setTipo(e.target.value)}
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="referto_medico">Referto medico</option>
              <option value="analisi">Analisi di laboratorio</option>
              <option value="ricetta">Ricetta / Prescrizione</option>
              <option value="immagine">Immagine diagnostica</option>
              <option value="visita">Visita specialistica</option>
              <option value="altro">Altro</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Link Documento Google Drive (opzionale)</label>
            <input
              type="url"
              value={link}
              onChange={e => setLink(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Note cliniche (opzionale)</label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Es. Valori nei limiti, controllo tra 6 mesi..."
              rows={3}
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow"
          >
            {saving ? 'Salvataggio...' : 'Salva Referto'}
          </button>
        </form>
      </div>

      {/* Elenco referti */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-3">
        <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
          <FileText className="w-4 h-4 text-sky-400" /> Referti salvati ({referti.length})
        </h3>
        {loading ? (
          <p className="text-xs text-slate-500 italic">Caricamento...</p>
        ) : referti.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Nessun referto salvato.</p>
        ) : (
          <div className="space-y-2">
            {referti.map(r => (
              <div key={r.id} className="bg-slate-900 p-3 rounded-xl border border-slate-700/50 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-100 truncate">{r.titolo}</p>
                    <p className="text-xs text-slate-400">{r.tipo.replace(/_/g, ' ')} • {new Date(r.created_at).toLocaleDateString()}</p>
                    {r.note && <p className="text-xs text-slate-300 mt-1">{r.note}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {r.url_documento && (
                      <a
                        href={r.url_documento}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-sky-500/10 text-sky-400 rounded-lg hover:bg-sky-500/20 transition"
                        title="Apri documento"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteReferto(r.id)}
                      className="p-2 bg-rose-500/10 text-rose-400 rounded-lg hover:bg-rose-500/20 transition"
                      title="Elimina"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
