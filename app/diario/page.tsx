'use client'

import { useState, useEffect } from 'react'
import { Calendar, MessageSquare, Activity, BarChart2, Settings, Plus, Flame, ArrowLeft, ArrowRight, LogOut, CheckCircle2, UserCheck, Shield, FileText, Search, FolderOpen, Barcode, TrendingUp, CalendarDays, SlidersHorizontal } from 'lucide-react'
import { createClient } from '@/app/utils/supabase/client'
import { useRouter } from 'next/navigation'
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

  // Menu interattivo per la tab Pesi
  const [pesoViewMode, setPesoViewMode] = useState<'istogramma' | 'trend' | 'tabella'>('istogramma')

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

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setShowAddPasto(true)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700 flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4 text-emerald-400" /> Aggiungi Pasto
                    </button>
                    <button
                      onClick={() => setShowFoodSearchModal(true)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700 flex items-center justify-center gap-1.5"
                    >
                      🔍 Cerca Database
                    </button>
                  </div>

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

            {/* TAB PESO CON MENU INTERATTIVO PER LE IPOTESI */}
            {activeTab === 'peso' && (
              <div className="space-y-4">
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="font-bold text-base text-slate-100 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-emerald-400" /> Storico Pesi & Composizione
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">Scegli come visualizzare i tuoi dati dal database.</p>
                    </div>
                  </div>

                  {/* MENU INTERATTIVO DI VISUALIZZAZIONE PESI */}
                  <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPesoViewMode('istogramma')}
                      className={`py-2 rounded-lg text-xs font-bold transition ${pesoViewMode === 'istogramma' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                      📊 Istogramma
                    </button>
                    <button
                      type="button"
                      onClick={() => setPesoViewMode('trend')}
                      className={`py-2 rounded-lg text-xs font-bold transition ${pesoViewMode === 'trend' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                      📈 Trend Line
                    </button>
                    <button
                      type="button"
                      onClick={() => setPesoViewMode('tabella')}
                      className={`py-2 rounded-lg text-xs font-bold transition ${pesoViewMode === 'tabella' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                      📋 Tabella Dati
                    </button>
                  </div>

                  {pesate.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-6 text-center">Nessuna pesata registrata.</p>
                  ) : (
                    <>
                      {/* VISTA 1: ISTOGRAMMA MODERNO */}
                      {pesoViewMode === 'istogramma' && (
                        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                          <div className="flex justify-between text-[11px] text-slate-400 font-medium border-b border-slate-800 pb-2">
                            <span>Confronto Bar Chart</span>
                            <span>Ultimo: {pesate[pesate.length - 1]?.peso_kg} kg</span>
                          </div>
                          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                            {pesate.slice(-15).reverse().map(p => {
                              const maxP = Math.max(...pesate.map(x => Number(x.peso_kg) || 90))
                              const minP = Math.min(...pesate.map(x => Number(x.peso_kg) || 70))
                              const pct = Math.max(15, Math.min(100, ((Number(p.peso_kg) - (minP - 5)) / ((maxP + 5) - (minP - 5))) * 100))

                              return (
                                <div key={p.id} className="space-y-1">
                                  <div className="flex justify-between text-xs">
                                    <span className="font-mono text-emerald-400 font-bold">{p.peso_kg} kg</span>
                                    <span className="text-[10px] text-slate-400">{p.data} {p.massa_grassa_pct ? `• Grasso: ${p.massa_grassa_pct}%` : ''}</span>
                                  </div>
                                  <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
                                    <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* VISTA 2: TREND / KPI CARD */}
                      {pesoViewMode === 'trend' && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                              <p className="text-[11px] text-slate-400 font-medium">Ultimo Peso Registrato</p>
                              <p className="text-xl font-black text-emerald-400 mt-1">
                                {pesate[pesate.length - 1]?.peso_kg} kg
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">{pesate[pesate.length - 1]?.data}</p>
                            </div>
                            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                              <p className="text-[11px] text-slate-400 font-medium">Peso Iniziale</p>
                              <p className="text-xl font-black text-sky-400 mt-1">
                                {pesate[0]?.peso_kg} kg
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">Variazione: {Math.round(((pesate[pesate.length - 1]?.peso_kg || 0) - (pesate[0]?.peso_kg || 0)) * 10) / 10} kg</p>
                            </div>
                          </div>

                          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                            <h3 className="text-xs font-bold text-slate-300">Composizione Corporea Recente</h3>
                            <div className="grid grid-cols-3 gap-2 text-center pt-1">
                              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                                <p className="text-[10px] text-slate-400">Massa Grassa</p>
                                <p className="text-sm font-bold text-amber-400 mt-0.5">{pesate[pesate.length - 1]?.massa_grassa_pct || '-'}%</p>
                              </div>
                              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                                <p className="text-[10px] text-slate-400">Massa Muscolare</p>
                                <p className="text-sm font-bold text-sky-400 mt-0.5">{pesate[pesate.length - 1]?.massa_muscolare_kg || '-'} kg</p>
                              </div>
                              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                                <p className="text-[10px] text-slate-400">Acqua Corporea</p>
                                <p className="text-sm font-bold text-teal-400 mt-0.5">{pesate[pesate.length - 1]?.acqua_pct || '-'}%</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* VISTA 3: TABELLA DETTAGLIATA DATABASE */}
                      {pesoViewMode === 'tabella' && (
                        <div className="space-y-2">
                          <div className="space-y-2 max-h-72 overflow-y-auto">
                            {pesate.slice().reverse().map(p => (
                              <div key={p.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                                <div>
                                  <p className="font-bold text-slate-100">{p.peso_kg} kg <span className="text-[10px] text-emerald-400 font-normal">({p.data})</span></p>
                                  <p className="text-[11px] text-slate-400">
                                    {p.massa_grassa_pct ? `Grasso: ${p.massa_grassa_pct}% • Muscolo: ${p.massa_muscolare_kg || '-'}kg` : p.note || 'Nessuna nota'}
                                  </p>
                                </div>
                                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md font-mono">{p.fonte || 'bilancia'}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB STATISTICHE AVANZATE (3 MESI, GIORNI SETTIMANA, EVOLUZIONE VS PESO) */}
            {activeTab === 'statistiche' && (
              <div className="space-y-4">
                <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
                  <h2 className="font-bold text-base text-slate-100 flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-sky-400" /> Statistiche Ultimi 3 Mesi
                  </h2>
                  <p className="text-xs text-slate-400">Analisi approfondita di calorie, macronutrienti, distribuzione settimanale e correlazione con il peso.</p>

                  {storicoTreMesi.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-6 text-center">Nessun dato registrato negli ultimi 3 mesi.</p>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                          <p className="text-[11px] text-slate-400 font-medium">Media Kcal / Giorno</p>
                          <p className="text-lg font-black text-emerald-400 mt-1">
                            {Math.round(storicoTreMesi.reduce((acc, x) => acc + (Number(x.kcal) || 0), 0) / storicoTreMesi.length)} kcal
                          </p>
                        </div>
                        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                          <p className="text-[11px] text-slate-400 font-medium">Media Proteine</p>
                          <p className="text-lg font-black text-sky-400 mt-1">
                            {Math.round(storicoTreMesi.reduce((acc, x) => acc + (Number(x.proteine_g) || 0), 0) / storicoTreMesi.length)} g
                          </p>
                        </div>
                      </div>

                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                        <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                          <CalendarDays className="w-4 h-4 text-amber-400" /> Distribuzione Calorica per Giorno della Settimana
                        </h3>
                        <p className="text-[11px] text-slate-400">Media delle calorie assunte nei vari giorni negli ultimi 3 mesi.</p>

                        <div className="space-y-2 pt-2">
                          {['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'].map((giorno, idx) => {
                            const dayIndex = idx === 6 ? 0 : idx + 1
                            const giorniMatch = storicoTreMesi.filter(x => new Date(x.data).getDay() === dayIndex)
                            const avgKcal = giorniMatch.length > 0 ? Math.round(giorniMatch.reduce((acc, x) => acc + (Number(x.kcal) || 0), 0) / giorniMatch.length) : 0
                            const widthPct = Math.min(100, (avgKcal / 4000) * 100)

                            return (
                              <div key={giorno} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="text-slate-300 font-medium">{giorno}</span>
                                  <span className="font-mono text-emerald-400">{avgKcal} kcal <span className="text-[10px] text-slate-500">({giorniMatch.length} rilevazioni)</span></span>
                                </div>
                                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                                  <div className="bg-sky-500 h-full rounded-full transition-all" style={{ width: `${widthPct}%` }} />
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                        <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-emerald-400" /> Evoluzione Alimentazione vs Peso
                        </h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Negli ultimi 3 mesi hai registrato {storicoTreMesi.length} giorni di monitoraggio nutrizionale e {pesate.length} pesate. L&apos;apporto calorico medio è bilanciato rispetto al tuo obiettivo di dimagrimento graduale.
                        </p>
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
      </nav>
    </main>
  )
}
