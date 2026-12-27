'use client'

import { useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { FileText, Printer, Download, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react'

export default function ExportReportTab({ profilo }: { profilo: any }) {
  const [generating, setGenerating] = useState(false)
  const [reportText, setReportText] = useState<string | null>(null)
  const supabase = createClient()

  async function handleGenerateMedicalReport() {
    if (!profilo?.id) return
    setGenerating(true)
    try {
      // 1. Carica diario recente
      const { data: pasti } = await supabase
        .from('diario_giornaliero')
        .select('*')
        .eq('profilo_id', profilo.id)
        .order('data', { ascending: false })
        .limit(30)

      // 2. Carica pesate
      const { data: pesate } = await supabase
        .from('pesate')
        .select('*')
        .eq('profilo_id', profilo.id)
        .order('data', { ascending: false })
        .limit(10)

      // 3. Carica referti
      const { data: referti } = await supabase
        .from('referti')
        .select('*')
        .eq('profilo_id', profilo.id)
        .order('created_at', { ascending: false })

      const summaryPayload = {
        paziente: profilo.nome,
        eta: profilo.eta || 'N/D',
        sesso: profilo.sesso || 'N/D',
        pesoAttuale: profilo.peso_attuale_kg || 'N/D',
        pesoObiettivo: profilo.peso_obiettivo_kg || 'N/D',
        obiettivoKcal: profilo.obiettivo_kcal_max || 2000,
        ultimiPasti: pasti || [],
        ultimePesate: pesate || [],
        refertiMedici: referti || []
      }

      const prompt = `Genera un Report Clinico e Nutrizionale formale e dettagliato per il medico curante basato sui seguenti dati del paziente:\n\n${JSON.stringify(summaryPayload, null, 2)}\n\nIncludi: Anamnesi recente, andamento ponderale, aderenza calorica e raccomandazioni cliniche.`

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, data_corrente: new Date().toISOString().split('T')[0] })
      })
      const data = await res.json()
      if (data.success) {
        setReportText(data.message)
      } else {
        setReportText(`Errore generazione report: ${data.error}`)
      }
    } catch (e: any) {
      setReportText(`Errore di rete: ${e.message}`)
    }
    setGenerating(false)
  }

  function handlePrint() {
    window.print()
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-500/10 rounded-xl text-sky-400">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-slate-100">Report Clinico per il Medico</h2>
            <p className="text-xs text-slate-400">Genera un report formale riassuntivo stampabile ed esportabile in PDF.</p>
          </div>
        </div>

        <button
          onClick={handleGenerateMedicalReport}
          disabled={generating}
          className="w-full bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-lg flex items-center justify-center gap-2"
        >
          <Sparkles className="w-5 h-5 text-amber-300 animate-spin" />
          {generating ? 'Generazione Report in corso...' : 'Genera Report Medico Ufficiale'}
        </button>

        {reportText && (
          <div className="space-y-4 pt-2">
            <div className="bg-slate-900 border border-emerald-500/40 p-5 rounded-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" /> Report Pronto per la Stampa
                </div>
                <button
                  onClick={handlePrint}
                  className="bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
                >
                  <Printer className="w-4 h-4" /> Stampa / Salva PDF
                </button>
              </div>
              <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans bg-slate-950 p-4 rounded-xl border border-slate-800">
                {reportText}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
