import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')
  const barcode = searchParams.get('barcode')

  try {
    if (barcode) {
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`)
      const data = await res.json()
      if (data.status === 1 && data.product) {
        const p = data.product
        const nut = p.nutriments || {}
        const foodItem = {
          name: p.product_name || 'Prodotto sconosciuto',
          brand: p.brands || 'Generico',
          kcal: nut['energy-kcal_100g'] || nut['energy-kcal'] || 0,
          proteine_g: nut['proteins_100g'] || 0,
          carboidrati_g: nut['carbohydrates_100g'] || 0,
          grassi_g: nut['fat_100g'] || 0,
        }
        return NextResponse.json({ success: true, product: foodItem })
      }
      return NextResponse.json({ success: false, error: 'Prodotto non trovato' }, { status: 404 })
    }

    if (query) {
      const res = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=20`)
      const data = await res.json()
      const products = (data.products || []).filter((p: any) => p.product_name && p.nutriments?.['energy-kcal_100g'] !== undefined).map((p: any) => {
        const nut = p.nutriments || {}
        return {
          id: p.id || p._id,
          name: p.product_name,
          brand: p.brands || 'Generico',
          kcal: Math.round(nut['energy-kcal_100g'] || 0),
          proteine_g: Math.round((nut['proteins_100g'] || 0) * 10) / 10,
          carboidrati_g: Math.round((nut['carbohydrates_100g'] || 0) * 10) / 10,
          grassi_g: Math.round((nut['fat_100g'] || 0) * 10) / 10,
        }
      })
      return NextResponse.json({ success: true, products })
    }

    return NextResponse.json({ success: false, error: 'Parametro q o barcode mancante' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
