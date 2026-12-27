'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/utils/supabase/client'
import { Users, UserCheck, Shield, Activity, Calendar, CheckCircle, XCircle, LogOut, Search, FolderOpen, FileText, Pill, AlertTriangle, Printer, Save } from 'lucide-react'

export default function MedicoDashboard({ profilo, onLogout }: { profilo: any, onLogout: () => void }) {
  const [assistiti, setAssistiti] = useState<any[]>([])
  const [richieste, setRichieste] = useState<any[]>([])
  const [pazienteSelezionato, setPazienteSelezionato] = useState<any>(null)
  const [pastiPaziente, setPastiPaziente] = useState<any[]>([])
  const [pesatePaziente, setPesatePaziente] = useState<any[]>([])
  const [refertiPaziente, setRefertiPaziente] = useState<any[]>([])
  const [notaClinica, setNotaClinica] = useState({
    terapia: '',
    allergie: '',
    patologie: '',
    note_prescrizione: ''
  })
  const [savingNota, setSavingNota] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadMedicoData()
  }, [])

  async function loadMedicoData() {
    setLoading(true)
    const { data: assData } = await supabase
      .from('profili')
      .select('*')
      .eq('medico_id', profilo.id)
    setAssistiti(assData || [])

    const { data: richRaw } = await supabase
      .from('richieste_medico')
      .select('*')
      .eq('medico_id', profilo.id)
      .eq('stato', 'in_attesa')

    if (richRaw && richRaw.length > 0) {
      const ar = []
      for (const r of richRaw) {
        const { data: p } = await supabase.from('profili').select('*').eq('id', r.paziente_id).single()
        ar.push({ ...r, paziente: p })
      }
      setRichieste(ar)
    } else {
      setRichieste([])
    }

    setLoading(false)
  }

  async function handleApprovaRichiesta(richiestaId: string, pazienteId: string) {
    await supabase.from('richieste_medico').update({ stato: 'approvata' }).eq('id', richiestaId)
    await supabase.from('profili').update({ medico_id: profilo.id }).eq('id', pazienteId)
    loadMedicoData()
  }

  async function handleRifiutaRichiesta(richiestaId: string) {
    await supabase.from('richieste_medico').update({ stato: 'rifiutata' }).eq('id', richiestaId)
    loadMedicoData()
  }

  async function selezionaPaziente(paz: any) {
    setPazienteSelezionato(paz)

    const { data: pasti } = await supabase
      .from('diario_giornaliero')
      .select('*')
      .eq('profilo_id', paz.id)
      .order('data', { ascending: false })
      .limit(20)
    setPastiPaziente(pasti || [])

    const { data: pesate } = await supabase
      .from('pesate')
      .select('*')
      .eq('profilo_id', paz.id)
      .order('data', { ascending: false })
    setPesatePaziente(pesate || [])

    const { data: referti } = await supabase
      .from('referti')
      .select('*')
      .eq('profilo_id', paz.id)
      .order('created_at', { ascending: false })
    setRefertiPaziente(referti || [])

    // Carica note cliniche esistenti
    const { data: nota } = await supabase
      .from('note_cliniche')
      .select('*')
      .eq('paziente_id', paz.id)
      .single()

    if (nota) {
      setNotaClinica({
        terapia: nota.terapia || '',
        allergie: nota.allergie || '',
        patologie: nota.patologie || '',
        note_prescrizione: nota.note_prescrizione || ''
      })
    } else {
      setNotaClinica({ terapia: '', allergie: '', patologie: '', note_prescrizione: '' })
    }
  }

  async function handleSaveNotaClinica(e: React.FormEvent) {
    e.preventDefault()
    if (!pazienteSelezionato) return
    setSavingNota(true)

    const { data: existing } = await supabase
      .from('note_cliniche')
      .select('id')
      .eq('paziente_id', pazienteSelezionato.id)
      .single()

    if (existing) {
      await supabase
        .from('note_cliniche')
        .update({
          terapia: notaClinica.terapia,
          allergie: notaClinica.allergie,
          patologie: notaClinica.patologie,
          note_prescrizione: notaClinica.note_prescrizione,
          updated_at: new Date().toISOString()
        })
        .eq('id', existing.id)
    } else {
      await supabase
        .from('note_cliniche')
        .insert({
          paziente_id: pazienteSelezionato.id,
          medico_id: profilo.id,
          terapia: notaClinica.terapia,
          allergie: notaClinica.allergie,
          patologie: notaClinica.patologie,
          note_prescrizione: notaClinica.note_prescrizione
        })
    }

    setSavingNota(false)
    alert('Scheda clinica e prescrizioni salvate con successo!')
  }

  function handlePrintPatientReport() {
    window.print()
  }

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="bg-slate-800 p-5 rounded-2xl border border-slate-700 flex justify-between items-center shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-sky-500/10 rounded-xl text-sky-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black">HappyDoctor · Area Clinica Medico ({profilo.nome})</h1>
              <p className="text-xs text-slate-400">ID Medico: <span className="font-mono text-sky-400">{profilo.id}</span> (Condividi questo ID con i tuoi pazienti)</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-4 h-4" /> Esci
          </button>
        </header>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Colonna Sinistra: Richieste e Assistiti */}
          <div className="space-y-6 md:col-span-1">
            <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4">
              <h2 className="font-bold text-sm text-amber-400 flex items-center gap-2">
                <Users className="w-4 h-4" /> Richieste Pazienti ({richieste.length})
              </h2>
              <div className="space-y-3">
                {richieste.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Nessuna richiesta in attesa.</p>
                ) : (
                  richieste.map(r => (
                    <div key={r.id} className="bg-slate-900 p-3 rounded-xl border border-slate-700 space-y-2">
                      <p className="text-sm font-bold text-slate-200">{r.paziente?.nome || 'Paziente'}</p>
                      <p className="text-[11px] text-slate-400">Richiesta del {new Date(r.created_at).toLocaleDateString()}</p>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleApprovaRichiesta(r.id, r.paziente_id)}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Accetta
                        </button>
                        <button
                          onClick={() => handleRifiutaRichiesta(r.id)}
                          className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Rifiuta
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-4">
              <h2 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                <UserCheck className="w-4 h-4" /> I Miei Pazienti ({assistiti.length})
              </h2>
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {assistiti.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Nessun paziente assistito collegato.</p>
                ) : (
                  assistiti.map(p => (
                    <div
                      key={p.id}
                      onClick={() => selezionaPaziente(p)}
                      className={`p-3 rounded-xl border cursor-pointer transition ${pazienteSelezionato?.id === p.id ? 'bg-sky-600/20 border-sky-500' : 'bg-slate-900 border-slate-700 hover:border-slate-600'}`}
                    >
                      <p className="font-bold text-sm text-slate-100">{p.nome}</p>
                      <p className="text-xs text-slate-400">Peso: {p.peso_attuale_kg || '-'} kg • Obiettivo: {p.obiettivo_peso || '-'}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Colonna Destra: Dettaglio Paziente & Scheda Medico 2000 */}
          <div className="md:col-span-2 space-y-6">
            {!pazienteSelezionato ? (
              <div className="bg-slate-800 p-10 rounded-2xl border border-slate-700 text-center space-y-3 h-full flex flex-col justify-center items-center">
                <Activity className="w-12 h-12 text-slate-600 animate-pulse" />
                <h3 className="font-bold text-lg text-slate-300">Seleziona un paziente</h3>
                <p className="text-xs text-slate-500 max-w-sm">Clicca su un paziente dalla lista per visualizzare la scheda clinica Medico 2000, anamnesi, prescrizioni e diario alimentare.</p>
              </div>
            ) : (
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-6">
                <div className="flex justify-between items-center border-b border-slate-700 pb-4">
                  <div>
                    <h2 className="font-black text-xl text-slate-100">{pazienteSelezionato.nome}</h2>
                    <p className="text-xs text-slate-400">Sesso: {pazienteSelezionato.sesso || '-'} • Altezza: {pazienteSelezionato.altezza_cm || '-'} cm • Peso Obiettivo: {pazienteSelezionato.peso_obiettivo_kg || '-'} kg</p>
                  </div>
                  <button
                    onClick={handlePrintPatientReport}
                    className="bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
                  >
                    <Printer className="w-4 h-4" /> Stampa Cartella
                  </button>
                </div>

                {/* Scheda Medico 2000: Anamnesi, Terapia e Prescrizioni */}
                <form onSubmit={handleSaveNotaClinica} className="bg-slate-900 p-5 rounded-2xl border border-slate-700 space-y-4">
                  <h3 className="font-bold text-sm text-sky-400 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Scheda Clinica &amp; Prescrizioni (Medico 2000)
                  </h3>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-400 font-semibold">Patologie Pregresse / Croniche</label>
                      <input
                        type="text"
                        value={notaClinica.patologie}
                        onChange={e => setNotaClinica({ ...notaClinica, patologie: e.target.value })}
                        placeholder="Es. Ipertensione lieve..."
                        className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 font-semibold">Allergie &amp; Intolleranze</label>
                      <input
                        type="text"
                        value={notaClinica.allergie}
                        onChange={e => setNotaClinica({ ...notaClinica, allergie: e.target.value })}
                        placeholder="Es. Glutine, Nichel..."
                        className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 font-semibold">Terapia Farmacologica in Corso</label>
                    <textarea
                      value={notaClinica.terapia}
                      onChange={e => setNotaClinica({ ...notaClinica, terapia: e.target.value })}
                      placeholder="Es. Farmaco X 1 compressa al mattino..."
                      rows={2}
                      className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 font-semibold">Note di Prescrizione / Dieta Consigliata dal Medico</label>
                    <textarea
                      value={notaClinica.note_prescrizione}
                      onChange={e => setNotaClinica({ ...notaClinica, note_prescrizione: e.target.value })}
                      placeholder="Es. Ridurre l'apporto di sodio, aumentare l'idratazione..."
                      rows={2}
                      className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingNota}
                    className="w-full bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2.5 rounded-xl text-xs transition shadow flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> {savingNota ? 'Salvataggio...' : 'Salva Scheda Clinica e Prescrizioni'}
                  </button>
                </form>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-700">
                    <p className="text-xs text-slate-400">Target Calorico</p>
                    <p className="text-lg font-black text-emerald-400">{pazienteSelezionato.obiettivo_kcal_max || 2000} <span className="text-xs font-normal text-slate-400">kcal</span></p>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-700">
                    <p className="text-xs text-slate-400">Peso Attuale</p>
                    <p className="text-lg font-black text-sky-400">{pazienteSelezionato.peso_attuale_kg || '-'} <span className="text-xs font-normal text-slate-400">kg</span></p>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-700">
                    <p className="text-xs text-slate-400">Target Proteine</p>
                    <p className="text-lg font-black text-amber-400">{pazienteSelezionato.obiettivo_proteine_min || 120} <span className="text-xs font-normal text-slate-400">g</span></p>
                  </div>
                </div>

                {/* Storico Pesate & Referti */}
                <div className="space-y-3">
                  <h3 className="font-bold text-sm text-slate-200">Storico Pesate &amp; Referti Caricati</h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {pesatePaziente.length === 0 && refertiPaziente.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">Nessun dato o referto registrato.</p>
                    ) : (
                      <>
                        {pesatePaziente.map(pe => (
                          <div key={pe.id} className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg text-xs">
                            <span className="text-slate-300 font-medium">Pesata del {pe.data}</span>
                            <span className="font-bold text-emerald-400">{pe.peso_kg} kg</span>
                          </div>
                        ))}
                        {refertiPaziente.map(r => (
                          <div key={r.id} className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg text-xs">
                            <span className="text-sky-300 font-medium">Referto: {r.titolo}</span>
                            {r.url_documento && (
                              <a href={r.url_documento} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">Visualizza</a>
                            )}
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
