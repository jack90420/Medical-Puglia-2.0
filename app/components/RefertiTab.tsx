'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import {
  FileText,
  Upload,
  ExternalLink,
  Trash2,
  Sparkles,
  CheckCircle2,
  FileUp,
  ShieldCheck
} from 'lucide-react'

interface Referto {
  id: string
  created_at: string
  titolo: string
  tipo: string
  note: string | null
  url_documento: string | null
  file_path: string | null
}

export default function RefertiTab({ profilo, onProfileUpdated }: { profilo: any, onProfileUpdated?: () => void }) {
  const [referti, setReferti] = useState<Referto[]>([])
  const [titolo, setTitolo] = useState('')
  const [tipo, setTipo] = useState('referto_medico')
  const [note, setNote] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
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

  async function handleUploadAndSave(e: React.FormEvent) {
    e.preventDefault()
    if (!profilo?.id || !titolo) return
    setUploading(true)

    let publicUrl: string | null = null
    let filePath: string | null = null

    if (selectedFile) {
      const fileExt = selectedFile.name.split('.').pop()
      const fileName = `${profilo.id}_${Date.now()}.${fileExt}`
      filePath = fileName

      const { error: uploadError } = await supabase.storage
        .from('referti-medici')
        .upload(fileName, selectedFile)

      if (uploadError) {
        alert(`Errore caricamento file: ${uploadError.message}`)
        setUploading(false)
        return
      }

      const { data: publicData } = supabase.storage
        .from('referti-medici')
        .getPublicUrl(fileName)

      publicUrl = publicData.publicUrl
    }

    const { error: dbError } = await supabase.from('referti').insert({
      profilo_id: profilo.id,
      titolo,
      tipo,
      note: note || null,
      url_documento: publicUrl,
      file_path: filePath
    })

    setUploading(false)
    if (dbError) {
      alert(`Errore salvataggio referto: ${dbError.message}`)
      return
    }

    setTitolo('')
    setNote('')
    setSelectedFile(null)
    loadReferti()
    alert('Documento caricato e salvato con successo su Supabase Storage!')
  }

  async function handleGenerateAiSummary() {
    setSummaryLoading(true)
    setAiSummary(null)
    try {
      const refertiText = referti.map(r => `- ${r.titolo} (${r.tipo}): ${r.note || 'Nessuna nota'} [URL: ${r.url_documento || 'N/A'}]`).join('\n')
      const prompt = `Analizza i seguenti referti medici e documenti caricati dall'utente e genera un riepilogo clinico strutturato con le azioni consigliate al momento:\n\nElenco Referti:\n${refertiText}`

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

  async function handleDeleteReferto(id: string, filePath: string | null) {
    if (!confirm('Eliminare questo referto?')) return
    if (filePath) {
      await supabase.storage.from('referti-medici').remove([filePath])
    }
    await supabase.from('referti').delete().eq('id', id)
    loadReferti()
  }

  return (
    <div className="space-y-6">
      {/* Sezione Supabase Storage & AI Summary */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-lg text-slate-200">Supabase Storage &amp; Referti</h2>
          </div>
          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-lg font-semibold">Cloud Sicuro</span>
        </div>
        <p className="text-xs text-slate-400">
          Carica direttamente i tuoi referti in formato PDF o immagine. Verranno salvati in modo sicuro su Supabase Storage e potrai generarne un riepilogo clinico con l&apos;AI in un click.
        </p>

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

      {/* Form Caricamento File */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4">
        <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
          <FileUp className="w-4 h-4 text-sky-400" /> Carica Nuovo Documento
        </h3>
        <form onSubmit={handleUploadAndSave} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Titolo Documento</label>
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
            <label className="text-xs text-slate-400">Tipo di esame / documento</label>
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
            <label className="text-xs text-slate-400">Seleziona File (PDF o Immagine)</label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={e => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Note cliniche (opzionale)</label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Es. Valori nella norma..."
              rows={2}
              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl text-sm transition shadow flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Caricamento su Supabase...' : 'Carica e Salva Documento'}
          </button>
        </form>
      </div>

      {/* Elenco referti */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-3">
        <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
          <FileText className="w-4 h-4 text-sky-400" /> Documenti Salvati ({referti.length})
        </h3>
        {loading ? (
          <p className="text-xs text-slate-500 italic">Caricamento...</p>
        ) : referti.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Nessun documento caricato.</p>
        ) : (
          <div className="space-y-2">
            {referti.map(r => (
              <div key={r.id} className="bg-slate-900 p-3.5 rounded-xl border border-slate-700/50 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-100 truncate">{r.titolo}</p>
                    <p className="text-xs text-slate-400">{r.tipo.replace(/_/g, ' ')} • {new Date(r.created_at).toLocaleDateString()}</p>
                    {r.note && <p className="text-xs text-slate-300 mt-1">{r.note}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {r.url_documento && (
                      <a
                        href={r.url_documento}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-sky-500/10 text-sky-400 rounded-lg hover:bg-sky-500/20 transition"
                        title="Visualizza file"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteReferto(r.id, r.file_path)}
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
