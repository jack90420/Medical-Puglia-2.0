'use client'

import { useState } from 'react'
import { Search, Flame, Plus, X } from 'lucide-react'

export default function FoodSearchModal({ onClose, onSelectFood }: { onClose: () => void, onSelectFood: (food: any) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    try {
      const res = await fetch(`/api/food-search?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      if (data.success) {
        setResults(data.products || [])
      }
    } catch {
      alert('Errore durante la ricerca')
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex justify-center items-center p-4 z-50 overflow-y-auto">
      <div className="bg-slate-800 p-6 rounded-2xl w-full max-w-lg border border-slate-700 space-y-4 my-auto shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg text-slate-100 flex items-center gap-2">
            <Search className="w-5 h-5 text-emerald-400" /> Cerca Alimento (OpenFoodFacts)
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Es. Yogurt greco, Pane integrale, Pasta..."
            required
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-emerald-600 hover:bg-emerald-500 px-5 py-3 rounded-xl text-sm font-semibold text-white transition shadow"
          >
            {loading ? '...' : 'Cerca'}
          </button>
        </form>

        <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
          {results.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">Cerca tra migliaia di prodotti alimentari mondiali.</p>
          ) : (
            results.map((f, idx) => (
              <div key={idx} className="bg-slate-900 p-3.5 rounded-xl border border-slate-700/80 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-slate-100 text-sm">{f.name}</p>
                  <p className="text-[11px] text-slate-400">{f.brand} • P: {f.proteine_g}g | C: {f.carboidrati_g}g | G: {f.grassi_g}g (per 100g)</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-400 text-sm">{f.kcal} kcal</span>
                  <button
                    onClick={() => onSelectFood(f)}
                    className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition"
                    title="Aggiungi al diario"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
