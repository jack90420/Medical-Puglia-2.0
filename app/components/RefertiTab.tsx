'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import {
  FileText,
  Upload,
  XCircle,
  ExternalLink,
  FolderOpen,
  Info
} from 'lucide-react'

interface Referto {
  id: string
  created_at: string
  titolo: string
  tipo: string
  note: string | null
  url_documento: string | null
}

export default function RefertiTab({ profilo }: { profilo: any }) {
  const [referti, setReferti] = useState<Referto[]>([])
  const [titolo, setTitolo] = useState('')
  const [tipo, setTipo] = useState('referto_medico')
  const [note, setNote] = useState('')
  const [link, setLink] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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

  async function handleDeleteReferto(id: string) {
    if (!confirm('Eliminare questo referto?')) return
    await supabase.from('referti').delete().eq('id', id)
    loadReferti()
  }

  return (
    <div className="space-y-6">
      {/* Intestazione e link Google Drive */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-emerald-400" />
          <h2 className="font-bold text-lg text-slate-200">Referti Medici e Documenti</h2>
        </div>
        <p className="text-xs text-slate-400">
          Registra i tuoi referti medici (analisi, visite, ricette). Se colleghi un link Google Drive, l&apos;AI potrà leggerlo e analizzarlo nella chat.
        </p>

        <div className="p-3 rounded-xl flex items-center gap-2 text-xs bg-sky-500/10 text-sky-300">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            Consigliato: crea una cartella Google Drive dedicata (es. &quot;Referti Medici&quot;) e condividi i file come link pubblici o &quot;chiunque abbia il link&quot;. L&apos;AI potrà leggerli dalla chat.
          </span>
        </div>
      </div>

      {/* Form inserimento referto */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4">
        <h3 className="font-bold text-sm text-slate-200">Aggiungi Referto</h3>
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
            <label className="text-xs text-slate-400">Link Google Drive (opzionale)</label>
            <input
              type="url"
              value={link}
              onChange={e => setLink(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Note (opzionale)</label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Es. Colesterolo alto, seguire dieta ipocalorica..."
              rows={3}
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Upload className="w-3.5 h-3.5" />
            <span>Per ora i file sono linkati via Google Drive; presto sarà possibile caricarli direttamente nell&apos;app.</span>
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
                      <XCircle className="w-4 h-4" />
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
