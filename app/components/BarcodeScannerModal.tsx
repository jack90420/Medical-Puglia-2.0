'use client'

import { useState, useEffect, useRef } from 'react'
import { Scan, Barcode, X, Plus, CheckCircle2, Camera, StopCircle } from 'lucide-react'
import { BrowserMultiFormatReader } from '@zxing/library'

export default function BarcodeScannerModal({ onClose, onFoodFound }: { onClose: () => void, onFoodFound: (food: any) => void }) {
  const [barcodeInput, setBarcodeInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [product, setProduct] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null)

  useEffect(() => {
    return () => {
      stopCameraScan()
    }
  }, [])

  async function startCameraScan() {
    setError(null)
    setScanning(true)
    try {
      const codeReader = new BrowserMultiFormatReader()
      codeReaderRef.current = codeReader
      const videoInputDevices = await codeReader.listVideoInputDevices()

      if (videoInputDevices.length === 0) {
        setError('Nessuna fotocamera rilevata sul dispositivo.')
        setScanning(false)
        return
      }

      // Usa la fotocamera posteriore se disponibile
      const selectedDeviceId = videoInputDevices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('posteriore'))?.deviceId || videoInputDevices[0].deviceId

      codeReader.decodeFromVideoDevice(selectedDeviceId, videoRef.current!, (result, err) => {
        if (result) {
          const scannedText = result.getText()
          setBarcodeInput(scannedText)
          stopCameraScan()
          fetchProductByBarcode(scannedText)
        }
      })
    } catch (e: any) {
      setError(`Errore accesso fotocamera: ${e.message}`)
      setScanning(false)
    }
  }

  function stopCameraScan() {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset()
      codeReaderRef.current = null
    }
    setScanning(false)
  }

  async function handleSearchBarcode(e: React.FormEvent) {
    e.preventDefault()
    if (!barcodeInput.trim()) return
    await fetchProductByBarcode(barcodeInput.trim())
  }

  async function fetchProductByBarcode(code: string) {
    setLoading(true)
    setError(null)
    setProduct(null)

    try {
      const res = await fetch(`/api/food-search?barcode=${encodeURIComponent(code)}`)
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
            <Barcode className="w-6 h-6 text-emerald-400" /> Scanner Codice a Barre & OpenFoodFacts
          </h3>
          <button onClick={() => { stopCameraScan(); onClose(); }} className="p-1 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Inquadra il codice a barre del prodotto alimentare con la fotocamera o inseriscilo manualmente per calcolare istantaneamente calorie e macro tramite OpenFoodFacts.
        </p>

        {/* FOTOCAMERA SCANNER */}
        <div className="space-y-3">
          {scanning ? (
            <div className="relative bg-black rounded-xl overflow-hidden border border-emerald-500/50 aspect-video flex items-center justify-center">
              <video ref={videoRef} className="w-full h-full object-cover" />
              <div className="absolute inset-0 border-2 border-dashed border-emerald-400/60 m-8 rounded-lg pointer-events-none flex items-center justify-center">
                <span className="text-[11px] bg-black/60 text-emerald-300 px-3 py-1 rounded-full">Inquadra il codice a barre...</span>
              </div>
              <button
                type="button"
                onClick={stopCameraScan}
                className="absolute bottom-3 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow flex items-center gap-1.5"
              >
                <StopCircle className="w-4 h-4" /> Chiudi Fotocamera
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startCameraScan}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 rounded-xl text-xs transition shadow flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" /> Avvia Fotocamera per Scansione
            </button>
          )}
        </div>

        <form onSubmit={handleSearchBarcode} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Oppure inserisci il codice numerico (es. 8001505005826)</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={barcodeInput}
                onChange={e => setBarcodeInput(e.target.value)}
                placeholder="Codice a barre..."
                required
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
              onClick={() => { stopCameraScan(); onFoodFound(product); }}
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
