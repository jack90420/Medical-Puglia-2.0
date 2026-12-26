'use client'

import { useState } from 'react'
import { Scan, Barcode, X, Plus, CheckCircle2 } from 'lucide-react'

export default function BarcodeScannerModal({ onClose, onFoodFound }: { onClose: () => void, onFoodFound: (food: any) => void }) {
  const [barcodeInput, setBarcodeInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [product, setProduct] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSearchBarcode(e: React.FormEvent) {
    e.preventDefault()
    if (!barcodeInput.trim()) return
    setLoading(true)
    setError(null)
    setProduct(null)

    try {
      const res = await fetch(`/api/food-search?barcode=${encodeURIComponent(barcodeInput.trim())}`)
      const data = await res.json()
      if (data.success && data.product) {
        setProduct(data.product)
      } else {
        setError('Prodotto non trovato nel database OpenFoodFacts per questo codice a barre.')
      }
    } catch (e: any) {
      setError(`Errore di connessione: ${e.message}`)
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex justify-center items-center p-4 z-50">
      <div className="bg-slate-800 p-6 rounded-2xl w-full max-w-md border border-slate-700 space-y-5 shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg text-slate-100 flex items-center gap-2">
            <Barcode className="w-6 h-6 text-emerald-400" /> Scanner Codice a Barre
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Inserisci o scansiona il codice a barre numerico (EAN/UPC) del prodotto alimentare per calcolare automaticamente calorie e macronutrienti.
        </p>

        <form onSubmit={handleSearchBarcode} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Codice a barre (es. 8001505005826)</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={barcodeInput}
                onChange={e => setBarcodeInput(e.target.value)}
                placeholder="Inserisci codice..."
                required
                autoFocus
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-3 rounded-xl text-sm transition shadow"
              >
                {loading ? 'Cerca...' : 'Verifica'}
              </button>
            </div>
          </div>
        </form>

        {error && <p className="text-xs text-rose-400 bg-rose-500/10 p-3 rounded-xl">{error}</p>}

        {product && (
          <div className="bg-slate-900 p-4 rounded-xl border border-emerald-500/30 space-y-3 animate-fadeIn">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4" /> Prodotto Trovato!
            </div>
            <div>
              <p className="font-bold text-slate-100 text-base">{product.name}</p>
              <p className="text-xs text-slate-400">Marca: {product.brand}</p>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs bg-slate-800 p-2.5 rounded-lg">
              <div>
                <p className="text-slate-400">Kcal</p>
                <p className="font-bold text-emerald-400">{product.kcal}</p>
              </div>
              <div>
                <p className="text-slate-400">Prot</p>
                <p className="font-bold text-sky-400">{product.proteine_g}g</p>
              </div>
              <div>
                <p className="text-slate-400">Carbo</p>
                <p className="font-bold text-amber-400">{product.carboidrati_g}g</p>
              </div>
              <div>
                <p className="text-slate-400">Grassi</p>
                <p className="font-bold text-rose-400">{product.grassi_g}g</p>
              </div>
            </div>
            <button
              onClick={() => onFoodFound(product)}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition shadow flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Aggiungi al Diario
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
