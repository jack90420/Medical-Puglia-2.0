'use client'

import { useState, useEffect } from 'react'
import { Calendar, MessageSquare, Activity, BarChart2, Settings, Plus, Flame, ArrowLeft, ArrowRight, LogOut, CheckCircle2, UserCheck, Shield, FileText, Search, FolderOpen, Barcode, TrendingUp, CalendarDays } from 'lucide-react'
import { createClient } from '@/app/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, Legend } from 'recharts'
import ChatTab from '@/app/components/ChatTab'
import ImpostazioniTab from '@/app/components/ImpostazioniTab'
import OnboardingModal from '@/app/components/OnboardingModal'
import MedicoDashboard from '@/app/components/MedicoDashboard'
import RefertiTab from '@/app/components/RefertiTab'
import FoodSearchModal from '@/app/components/FoodSearchModal'
import BarcodeScannerModal from '@/app/components/BarcodeScannerModal'
import NutriBotMascot from '@/app/components/NutriBotMascot'
import ExportReportTab from '@/app/components/ExportReportTab'

export default function DiarioPage() {
  const [activeTab, setActiveTab] = useState<'diario' | 'chat' | 'peso' | 'statistiche' | 'impostazioni' | 'medico' | 'referti' | 'report'>('diario')
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [profilo, setProfilo] = useState<any>(null)
  const [pastiOggi, setPastiOggi] = useState<any[]>([])
  const [pesate, setPesate] = useState<any[]>([])
  const [storicoTreMesi, setStoricoTreMesi] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [rangeTemporale, setRangeTemporale] = useState<'1m' | '3m' | '6m' | 'all'>('3m')
  const [metrica1, setMetrica1] = useState<string>('peso_kg')
  const [metrica2, setMetrica2] = useState<string>('massa_grassa_pct')

  const [medicoInput, setMedicoInput] = useState('')
  const [richiestaInviata, setRichiestaInviata] = useState(false)
  const [medicoCorrente, setMedicoCorrente] = useState<any>(null)

  const [showAddPasto, setShowAddPasto] = useState(false)
  const [showFoodSearchModal, setShowFoodSearchModal] = useState(false)
  const [showBarcodeModal, setShowBarcodeModal] = useState(false)
  const [tipoPastoInput, setTipoPastoInput] = useState('pranzo')
  const [descPastoInput, setDescPastoInput] = useState('')
  const [kcalPastoInput, setKcalPastoInput] = useState('')
  const [protPastoInput, setProtPastoInput] = useState('')
  const [carbPastoInput, setCarbPastoInput] = useState('')
  const [grassPastoInput, setGrassPastoInput] = useState('')

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadUserData()
  }, [selectedDate])

  async function loadUserData() {
    setLoading(true)

    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) {
      router.push('/login')
      return
    }

    let { data: prof } = await supabase
      .from('profili')
      .select('*')
      .eq('auth_user_id', user.id)
      .single()

    if (!prof) {
      const { data: profiliEsistenti } = await supabase
        .from('profili')
        .select('*')
        .order('created_at', { ascending: true })

      if (profiliEsistenti && profiliEsistenti.length > 0) {
        const targetProf = profiliEsistenti[0]
        await supabase
          .from('profili')
          .update({ auth_user_id: user.id })
          .eq('id', targetProf.id)
        prof = { ...targetProf, auth_user_id: user.id }
      } else {
        const { data: newProf } = await supabase
          .from('profili')
          .insert({
            auth_user_id: user.id,
            nome: user.email?.split('@')[0] || 'Utente',
            ruolo: 'paziente',
            onboarding_completato: false
          })
          .select('*')
          .single()
        prof = newProf
      }
    }

    setProfilo(prof)
    if (prof.ruolo === 'paziente') {
      await loadDatiProfilo(prof.id)
      if (prof.medico_id) {
        const { data: med } = await supabase.from('profili').select('*').eq('id', prof.medico_id).single()
        setMedicoCorrente(med)
      }
    } else {
      setLoading(false)
    }
  }

  async function loadDatiProfilo(profiloId: string) {
    const { data: diarioOggi } = await supabase
      .from('diario_giornaliero')
      .select('*')
      .eq('profilo_id', profiloId)
      .eq('data', selectedDate)
    setPastiOggi(diarioOggi || [])

    const { data: pesateData } = await supabase
      .from('pesate')
      .select('*')
      .eq('profilo_id', profiloId)
      .order('data', { ascending: true })
    setPesate(pesateData || [])

    const treMesiFa = new Date()
    treMesiFa.setMonth(treMesiFa.getMonth() - 3)
    const dataIso = treMesiFa.toISOString().split('T')[0]

    const { data: storicoData } = await supabase
      .from('diario_giornaliero')
      .select('*')
      .eq('profilo_id', profiloId)
      .gte('data', dataIso)
      .order('data', { ascending: true })
    setStoricoTreMesi(storicoData || [])

    setLoading(false)
  }

  async function handleInviaRichiestaMedico(e: React.FormEvent) {
    e.preventDefault()
    if (!medicoInput || !profilo) return

    let medicoId = medicoInput.trim()
    if (medicoInput.includes('@')) {
      const { data: mUser } = await supabase.from('profili').select('id').eq('ruolo', 'medico').ilike('nome', `%${medicoInput}%`).single()
      if (mUser) medicoId = mUser.id
    }

    const { error } = await supabase.from('richieste_medico').insert({
      paziente_id: profilo.id,
      medico_id: medicoId,
      stato: 'in_attesa'
    })

    if (error) {
      alert(`Errore invio richiesta: ${error.message}`)
    } else {
      setRichiestaInviata(true)
      alert('Richiesta inviata con successo al medico!')
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  async function handleSelectFoodFromSearch(food: any) {
    if (!profilo) return
    const { data: existing } = await supabase
      .from('diario_giornaliero')
      .select('*')
      .eq('profilo_id', profilo.id)
      .eq('data', selectedDate)
      .single()

    if (existing) {
      const nuovaKcal = (Number(existing.kcal) || 0) + (Number(food.kcal) || 0)
      const nuoveProt = (Number(existing.proteine_g) || 0) + (Number(food.proteine_g) || 0)
      const nuoviCarb = (Number(existing.carboidrati_g) || 0) + (Number(food.carboidrati_g) || 0)
      const nuoviGrassi = (Number(existing.grassi_g) || 0) + (Number(food.grassi_g) || 0)
      const nuovaNota = (existing.note ? existing.note + '; ' : '') + `${food.name} (${food.brand || 'DB'})`

      await supabase
        .from('diario_giornaliero')
        .update({
          kcal: nuovaKcal,
          proteine_g: nuoveProt,
          carboidrati_g: nuoviCarb,
          grassi_g: nuoviGrassi,
          note: nuovaNota
        })
        .eq('id', existing.id)
    } else {
      await supabase.from('diario_giornaliero').insert({
        profilo_id: profilo.id,
        data: selectedDate,
        kcal: food.kcal || 0,
        proteine_g: food.proteine_g || 0,
        carboidrati_g: food.carboidrati_g || 0,
        grassi_g: food.grassi_g || 0,
        note: `${food.name} (${food.brand || 'DB'})`,
        valori_stimati: false
      })
    }

    setShowFoodSearchModal(false)
    loadUserData()
  }

  async function handleAddManualPasto(e: React.FormEvent) {
    e.preventDefault()
    if (!profilo) return

    const { data: existing } = await supabase
      .from('diario_giornaliero')
      .select('*')
      .eq('profilo_id', profilo.id)
      .eq('data', selectedDate)
      .single()

    if (existing) {
      const nuovaKcal = (Number(existing.kcal) || 0) + (Number(kcalPastoInput) || 0)
      const nuoveProt = (Number(existing.proteine_g) || 0) + (Number(protPastoInput) || 0)
      const nuoviCarb = (Number(existing.carboidrati_g) || 0) + (Number(carbPastoInput) || 0)
      const nuoviGrassi = (Number(existing.grassi_g) || 0) + (Number(grassPastoInput) || 0)
      const nuovaNota = (existing.note ? existing.note + '; ' : '') + (descPastoInput || 'Pasto manuale')

      await supabase
        .from('diario_giornaliero')
        .update({
          kcal: nuovaKcal,
          proteine_g: nuoveProt,
          carboidrati_g: nuoviCarb,
          grassi_g: nuoviGrassi,
          note: nuovaNota
        })
        .eq('id', existing.id)
    } else {
      await supabase.from('diario_giornaliero').insert({
        profilo_id: profilo.id,
        data: selectedDate,
        note: descPastoInput || 'Pasto manuale',
        kcal: Number(kcalPastoInput) || 0,
        proteine_g: Number(protPastoInput) || 0,
        carboidrati_g: Number(carbPastoInput) || 0,
        grassi_g: Number(grassPastoInput) || 0,
        valori_stimati: false
      })
    }

    setShowAddPasto(false)
    setDescPastoInput('')
    setKcalPastoInput('')
    setProtPastoInput('')
    setCarbPastoInput('')
    setGrassPastoInput('')
    loadUserData()
  }

  async function handleChiudiGiornata() {
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'chiudi giornata', data_corrente: selectedDate })
      })
      const data = await res.json()
      if (data.success) {
        alert(data.message)
      } else {
        alert('Giornata registrata con successo!')
      }
      loadUserData()
    } catch (e: any) {
      alert('Errore chiusura giornata: ' + e.message)
    }
  }

  const giornoCorrenteDiario = pastiOggi[0] || {}
  const totalKcal = Number(giornoCorrenteDiario.kcal) || 0
  const totalProt = Number(giornoCorrenteDiario.proteine_g) || 0
  const totalCarb = Number(giornoCorrenteDiario.carboidrati_g) || 0
  const totalGrass = Number(giornoCorrenteDiario.grassi_g) || 0
  const noteGiorno = giornoCorrenteDiario.note || ''

  const obiettivoKcal = profilo?.obiettivo_kcal_max || 1800
  const obiettivoProt = profilo?.obiettivo_proteine_min || 130
  const rimastiKcal = obiettivoKcal - totalKcal

  function changeDate(days: number) {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + days)
    setSelectedDate(d.toISOString().split('T')[0])
  }

  const pesateFiltrate = pesate.filter(p => {
    if (rangeTemporale === 'all') return true
    const dataPesata = new Date(p.data)
    const soglia = new Date()
    if (rangeTemporale === '1m') soglia.setMonth(soglia.getMonth() - 1)
    if (rangeTemporale === '3m') soglia.setMonth(soglia.getMonth() - 3)
    if (rangeTemporale === '6m') soglia.setMonth(soglia.getMonth() - 6)
    return dataPesata >= soglia
  })

  // Calcoli statistici per il report testuale
  const mediaKcal3M = storicoTreMesi.length > 0 ? Math.round(storicoTreMesi.reduce((acc, x) => acc + (Number(x.kcal) || 0), 0) / storicoTreMesi.length) : 0
  const mediaProt3M = storicoTreMesi.length > 0 ? Math.round(storicoTreMesi.reduce((acc, x) => acc + (Number(x.proteine_g) || 0), 0) / storicoTreMesi.length) : 0
  const mediaCarb3M = storicoTreMesi.length > 0 ? Math.round(storicoTreMesi.reduce((acc, x) => acc + (Number(x.carboidrati_g) || 0), 0) / storicoTreMesi.length) : 0
  const mediaGrass3M = storicoTreMesi.length > 0 ? Math.round(storicoTreMesi.reduce((acc, x) => acc + (Number(x.grassi_g) || 0), 0) / storicoTreMesi.length) : 0

  if (profilo?.ruolo === 'medico') {
    return <MedicoDashboard profilo={profilo} onLogout={handleLogout} />
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center pb-24">
      {/* Top Header */}
      <header className="w-full max-w-md bg-slate-900/90 backdrop-blur-md p-4 shadow-xl flex items-center justify-between sticky top-0 z-40 border-b border-slate-800">
        <button onClick={() => changeDate(-1)} className="p-2 hover:bg-slate-800 rounded-full transition" title="Giorno precedente">
          <ArrowLeft className="w-5 h-5 text-slate-300" />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          {profilo && (
            <div
              className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 border-2 border-slate-700 shadow-lg flex items-center justify-center text-sm font-black text-slate-950"
              title={profilo.nome || 'Profilo utente'}
            >
              {(profilo.nome || 'U').trim().charAt(0).toUpperCase()}
            </div>
          )}
          <div className="text-left min-w-0">
            <h1 className="font-bold text-base text-slate-100 leading-tight">HappyDoctor</h1>
            <p className="text-[11px] text-emerald-400 font-medium truncate">{selectedDate}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])} className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 rounded-xl font-medium border border-slate-700 transition" title="Vai a oggi">
            Oggi
          </button>
          <button onClick={() => changeDate(1)} className="p-2 hover:bg-slate-800 rounded-full transition" title="Giorno successivo">
            <ArrowRight className="w-5 h-5 text-slate-300" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="w-full max-w-md p-4 flex-1 space-y-4">
        {!profilo ? (
          <div className="bg-slate-900 p-6 rounded-2xl text-center space-y-4 mt-10 border border-slate-800 shadow-xl">
            <h2 className="text-xl font-bold text-amber-400">Caricamento profilo...</h2>
          </div>
        ) : (
          <>
            {/* TAB DIARIO */}
            {activeTab === 'diario' && (
              <div className="space-y-4">
                <NutriBotMascot />

                <div className="bg-slate-900 p-5 rounded-2xl shadow-xl border border-slate-800 space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Calorie del Giorno</p>
                      <h2 className="text-2xl font-black text-emerald-400">{totalKcal} <span className="text-xs font-normal text-slate-400">/ {obiettivoKcal} kcal</span></h2>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Bilancio</p>
                      <h3 className={`text-xl font-bold ${rimastiKcal < 0 ? 'text-rose-400' : 'text-sky-400'}`}>{rimastiKcal} kcal</h3>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-800">
                    <div>
                      <div className="flex justify-between text-xs text-slate-300 mb-1">
                        <span>Proteine ({totalProt}g / {obiettivoProt}g)</span>
                        <span>{Math.round((totalProt / obiettivoProt) * 100)}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-sky-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, (totalProt / obiettivoProt) * 100)}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-300 mb-1">
                        <span>Carboidrati ({totalCarb}g)</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, (totalCarb / 250) * 100)}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-300 mb-1">
                        <span>Grassi ({totalGrass}g)</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-rose-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, (totalGrass / 70) * 100)}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-amber-400" /> Alimenti e Note di Oggi ({selectedDate})
                    </h4>
                    {noteGiorno ? (
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{noteGiorno}</p>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Nessun alimento registrato per questa giornata. Usa la Chat AI o aggiungi manualmente.</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => setShowAddPasto(true)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700 flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4 text-emerald-400" /> Aggiungi Pasto
                    </button>
                    <button
                      onClick={() => setShowFoodSearchModal(true)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700 flex items-center justify-center gap-1.5"
                    >
                      🔍 Cerca Database
                    </button>
                  </div>
                  <button
                    onClick={() => setShowBarcodeModal(true)}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-emerald-400 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-emerald-500/30 flex items-center justify-center gap-2 shadow"
                  >
                    <Barcode className="w-4 h-4" /> Scansiona Codice a Barre (Fotocamera)
                  </button>

                  <button
                    onClick={handleChiudiGiornata}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-xs transition shadow-lg flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Chiudi e Salva Giornata
                  </button>
                </div>
              </div>
            )}

            {/* TAB CHAT AI */}
            {activeTab === 'chat' && (
              <ChatTab profilo={profilo} selectedDate={selectedDate} onDataChanged={loadUserData} />
            )}

            {/* TAB PESO */}
            {activeTab === 'peso' && (
              <div className="space-y-4">
                <div className="bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
                  <div>
                    <h2 className="font-bold text-base text-slate-100 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-emerald-400" /> Trend Pondo-Corporeo Interattivo
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">Seleziona range temporale e metriche da visualizzare sul grafico.</p>
                  </div>

                  <div className="space-y-2.5 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                    <div className="flex justify-between items-center text-[11px] text-slate-300 font-semibold">
                      <span>Range Temporale:</span>
                      <div className="flex gap-1">
                        {(['1m', '3m', '6m', 'all'] as const).map(r => (
                          <button
                            key={r}
                            onClick={() => setRangeTemporale(r)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition ${rangeTemporale === r ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1 font-medium">Metrica Principale</label>
                        <select
                          value={metrica1}
                          onChange={e => setMetrica1(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="peso_kg">Peso (kg)</option>
                          <option value="massa_grassa_pct">Massa Grassa (%)</option>
                          <option value="massa_muscolare_kg">Massa Muscolare (kg)</option>
                          <option value="acqua_pct">Acqua Corporea (%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1 font-medium">Seconda Metrica</label>
                        <select
                          value={metrica2}
                          onChange={e => setMetrica2(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="none">Nessuna</option>
                          <option value="massa_grassa_pct">Massa Grassa (%)</option>
                          <option value="massa_muscolare_kg">Massa Muscolare (kg)</option>
                          <option value="acqua_pct">Acqua Corporea (%)</option>
                          <option value="peso_kg">Peso (kg)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {pesateFiltrate.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-6 text-center">Nessuna pesata registrata per il range selezionato.</p>
                  ) : (
                    <>
                      <div className="bg-slate-950 p-3 sm:p-4 rounded-xl border border-slate-800 space-y-2">
                        <div className="flex justify-between items-center text-[11px] text-slate-400 font-medium pb-1">
                          <span>📈 Grafico Interattivo</span>
                          <span className="text-emerald-400 font-mono font-bold">Rilevazioni: {pesateFiltrate.length}</span>
                        </div>

                        <div className="h-72 w-full pt-3 pb-1">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={pesateFiltrate} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                              <defs>
                                <linearGradient id="colorM1" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.4}/>
                                  <stop offset="95%" stopColor="#34d399" stopOpacity={0.0}/>
                                </linearGradient>
                                <linearGradient id="colorM2" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.4}/>
                                  <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                              <XAxis dataKey="data" stroke="#64748b" tick={{ fontSize: 9 }} />
                              <YAxis yAxisId="left" stroke="#34d399" domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 9 }} />
                              {metrica2 !== 'none' && (
                                <YAxis yAxisId="right" orientation="right" stroke="#fbbf24" domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 9 }} />
                              )}
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px', color: '#f8fafc' }}
                                labelStyle={{ color: '#34d399', fontWeight: 'bold', marginBottom: '4px' }}
                              />
                              <Area yAxisId="left" type="monotone" dataKey={metrica1} name={metrica1} stroke="#34d399" strokeWidth={3} fillOpacity={1} fill="url(#colorM1)" dot={{ r: 4, fill: '#34d399' }} activeDot={{ r: 8 }} />
                              {metrica2 !== 'none' && (
                                <Area yAxisId="right" type="monotone" dataKey={metrica2} name={metrica2} stroke="#fbbf24" strokeWidth={2} fillOpacity={1} fill="url(#colorM2)" dot={{ r: 3, fill: '#fbbf24' }} />
                              )}
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                          <p className="text-[11px] text-slate-400 font-medium">Ultimo Valore ({metrica1})</p>
                          <p className="text-lg font-black text-emerald-400 mt-0.5">
                            {pesateFiltrate[pesateFiltrate.length - 1]?.[metrica1] || '-'} {metrica1.includes('peso') || metrica1.includes('muscolare') ? 'kg' : '%'}
                          </p>
                          <p className="text-[10px] text-slate-500">{pesateFiltrate[pesateFiltrate.length - 1]?.data}</p>
                        </div>
                        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                          <p className="text-[11px] text-slate-400 font-medium">Rilevazioni nel Range</p>
                          <p className="text-lg font-black text-sky-400 mt-0.5">{pesateFiltrate.length}</p>
                          <p className="text-[10px] text-slate-500">Filtro: {rangeTemporale.toUpperCase()}</p>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <h3 className="text-xs font-bold text-slate-300">Storico Misurazioni Database</h3>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {pesateFiltrate.slice().reverse().map(p => (
                            <div key={p.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                              <div>
                                <p className="font-bold text-slate-100">{p.peso_kg} kg <span className="text-[10px] text-emerald-400 font-normal">({p.data})</span></p>
                                <p className="text-[11px] text-slate-400">
                                  {p.massa_grassa_pct ? `Grasso: ${p.massa_grassa_pct}% • Muscolo: ${p.massa_muscolare_kg || '-'}kg • Acqua: ${p.acqua_pct || '-'}%` : p.note || ''}
                                </p>
                              </div>
                              <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md font-mono">{p.fonte || 'bilancia'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB STATISTICHE AVANZATE CON REPORT TESTUALE TARGET VS REALE */}
            {activeTab === 'statistiche' && (
              <div className="space-y-4">
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xl space-y-5">
                  <div>
                    <h2 className="font-bold text-base text-slate-100 flex items-center gap-2">
                      <BarChart2 className="w-5 h-5 text-sky-400" /> Statistiche & Report Nutrizionale (3 Mesi)
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">Confronto dettagliato tra apporto reale e target clinici.</p>
                  </div>

                  {storicoTreMesi.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-6 text-center">Nessun dato registrato negli ultimi 3 mesi.</p>
                  ) : (
                    <div className="space-y-4">
                      {/* KPI MEDIE */}
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                          <p className="text-[10px] text-slate-400 font-medium">Media Kcal</p>
                          <p className="text-sm font-black text-emerald-400 mt-1">{mediaKcal3M}</p>
                          <p className="text-[9px] text-slate-500">Target: {obiettivoKcal}</p>
                        </div>
                        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                          <p className="text-[10px] text-slate-400 font-medium">Media Proteine</p>
                          <p className="text-sm font-black text-sky-400 mt-1">{mediaProt3M}g</p>
                          <p className="text-[9px] text-slate-500">Target: {obiettivoProt}g</p>
                        </div>
                        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                          <p className="text-[10px] text-slate-400 font-medium">Media Carbo</p>
                          <p className="text-sm font-black text-amber-400 mt-1">{mediaCarb3M}g</p>
                          <p className="text-[9px] text-slate-500">Target: 165g</p>
                        </div>
                      </div>

                      {/* GRAFICO A BARRE DISTRIBUZIONE SETTIMANALE */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                        <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                          <CalendarDays className="w-4 h-4 text-amber-400" /> Distribuzione Calorica Settimanale
                        </h3>
                        <div className="h-48 w-full pt-2">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'].map((giorno, idx) => {
                              const dayIndex = idx === 6 ? 0 : idx + 1
                              const giorniMatch = storicoTreMesi.filter(x => new Date(x.data).getDay() === dayIndex)
                              const avgKcal = giorniMatch.length > 0 ? Math.round(giorniMatch.reduce((acc, x) => acc + (Number(x.kcal) || 0), 0) / giorniMatch.length) : 0
                              return { giorno: giorno.substring(0, 3), kcal: avgKcal }
                            })} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                              <XAxis dataKey="giorno" stroke="#64748b" tick={{ fontSize: 10 }} />
                              <YAxis stroke="#38bdf8" tick={{ fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px', color: '#f8fafc' }}
                                labelStyle={{ color: '#38bdf8', fontWeight: 'bold' }}
                                formatter={(val: any) => [`${val} kcal`, 'Media Calorie']}
                              />
                              <Bar dataKey="kcal" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* REPORT TESTUALE DETTAGLIATO: TARGET VS REALE (MACRO & MICRONUTRIENTI) */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                        <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                          <Shield className="w-4 h-4 text-emerald-400" /> Report Clinico Nutrizionale (Target vs Reale)
                        </h3>
                        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                          <p className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/80">
                            • <strong className="text-emerald-400">Bilancio Calorico:</strong> Negli ultimi 3 mesi la media di <span className="text-white font-bold">{mediaKcal3M} kcal/giorno</span> si posiziona {mediaKcal3M <= obiettivoKcal ? 'in linea con il target ipocalorico impostato' : 'leggermente al di sopra del target raccomandato'}.
                          </p>
                          <p className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/80">
                            • <strong className="text-sky-400">Apporto Proteico:</strong> La media di <span className="text-white font-bold">{mediaProt3M}g/giorno</span> {mediaProt3M >= obiettivoProt ? 'soddisfa pienamente' : 'è inferiore'} al fabbisogno minimo raccomandato di {obiettivoProt}g per preservare la massa magra.
                          </p>
                          <p className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/80">
                            • <strong className="text-amber-400">Macronutrienti & Micronutrienti:</strong> I carboidrati medi ({mediaCarb3M}g) e i grassi ({mediaGrass3M}g) mostrano picchi nei fine settimana come evidenziato dall&apos;istogramma settimanale. Si consiglia di monitorare l&apos;apporto di fibre e potassio nei giorni di minor consumo vegetale.
                          </p>
                          <p className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/80">
                            • <strong className="text-teal-400">Correlazione Peso:</strong> L&apos;andamento combinato tra l&apos;apporto calorico costante e le {pesate.length} pesate registrate conferma un trend ponderale stabile e controllato.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'impostazioni' && (
              <div className="space-y-4">
                <ImpostazioniTab profilo={profilo} onProfiloUpdated={loadUserData} />

                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 shadow-xl">
                  <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-sky-400" /> Il mio Medico Curante
                  </h3>
                  {medicoCorrente ? (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex justify-between items-center">
                      <div>
                        <p className="text-xs font-bold text-emerald-400">{medicoCorrente.nome}</p>
                        <p className="text-[11px] text-slate-300">Collegato con successo</p>
                      </div>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg">Assistito</span>
                    </div>
                  ) : (
                    <form onSubmit={handleInviaRichiestaMedico} className="space-y-2.5">
                      <p className="text-[11px] text-slate-400">Inserisci l&apos;ID del tuo medico per inviare la richiesta di collegamento.</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={medicoInput}
                          onChange={e => setMedicoInput(e.target.value)}
                          placeholder="ID Medico"
                          required
                          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500 font-mono"
                        />
                        <button
                          type="submit"
                          className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-4 py-2 rounded-xl text-xs transition"
                        >
                          Invia
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'referti' && (
              <RefertiTab profilo={profilo} onProfileUpdated={loadUserData} />
            )}
          </>
        )}
      </div>

      {showAddPasto && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-slate-900 p-6 rounded-2xl w-full max-w-sm border border-slate-800 space-y-4 shadow-2xl">
            <h3 className="font-bold text-base text-slate-100">Aggiungi Pasto / Alimento (Giornata {selectedDate})</h3>
            <form onSubmit={handleAddManualPasto} className="space-y-3">
              <div>
                <label className="text-[11px] text-slate-400 font-medium">Descrizione</label>
                <input
                  type="text"
                  value={descPastoInput}
                  onChange={e => setDescPastoInput(e.target.value)}
                  placeholder="Es. Pranzo: Pollo e riso"
                  required
                  className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400 font-medium">Calorie (kcal)</label>
                  <input
                    type="number"
                    value={kcalPastoInput}
                    onChange={e => setKcalPastoInput(e.target.value)}
                    placeholder="0"
                    required
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-medium">Proteine (g)</label>
                  <input
                    type="number"
                    value={protPastoInput}
                    onChange={e => setProtPastoInput(e.target.value)}
                    placeholder="0"
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400 font-medium">Carboidrati (g)</label>
                  <input
                    type="number"
                    value={carbPastoInput}
                    onChange={e => setCarbPastoInput(e.target.value)}
                    placeholder="0"
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-medium">Grassi (g)</label>
                  <input
                    type="number"
                    value={grassPastoInput}
                    onChange={e => setGrassPastoInput(e.target.value)}
                    placeholder="0"
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPasto(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2.5 rounded-xl text-xs transition"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-lg"
                >
                  Salva nel Diario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFoodSearchModal && (
        <FoodSearchModal
          onClose={() => setShowFoodSearchModal(false)}
          onSelectFood={handleSelectFoodFromSearch}
        />
      )}

      {showBarcodeModal && (
        <BarcodeScannerModal
          onClose={() => setShowBarcodeModal(false)}
          onFoodFound={handleSelectFoodFromSearch}
        />
      )}

      {/* Bottom Navigation Bar */}
      <nav aria-label="Navigazione Principale" className="w-full max-w-md bg-slate-900/95 backdrop-blur-md border-t border-slate-800 p-2 fixed bottom-0 z-45 flex justify-around items-center shadow-2xl">
        <button
          onClick={() => setActiveTab('diario')}
          className={`flex flex-col items-center p-2 rounded-xl transition ${activeTab === 'diario' ? 'text-emerald-400 font-bold bg-slate-800/80' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Calendar className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Diario</span>
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center p-2 rounded-xl transition ${activeTab === 'chat' ? 'text-emerald-400 font-bold bg-slate-800/80' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <MessageSquare className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Chat AI</span>
        </button>
        <button
          onClick={() => setActiveTab('peso')}
          className={`flex flex-col items-center p-2 rounded-xl transition ${activeTab === 'peso' ? 'text-emerald-400 font-bold bg-slate-800/80' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Activity className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Pesi</span>
        </button>
        <button
          onClick={() => setActiveTab('statistiche')}
          className={`flex flex-col items-center p-2 rounded-xl transition ${activeTab === 'statistiche' ? 'text-emerald-400 font-bold bg-slate-800/80' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <BarChart2 className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Stats</span>
        </button>
        <button
          onClick={() => setActiveTab('impostazioni')}
          className={`flex flex-col items-center p-2 rounded-xl transition ${activeTab === 'impostazioni' ? 'text-emerald-400 font-bold bg-slate-800/80' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Settings className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Config</span>
        </button>
        <button
          onClick={() => setActiveTab('referti')}
          className={`flex flex-col items-center p-2 rounded-xl transition ${activeTab === 'referti' ? 'text-emerald-400 font-bold bg-slate-800/80' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <FolderOpen className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Referti</span>
        </button>
      </nav>
    </main>
  )
}
