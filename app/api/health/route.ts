import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()

    // 1. Testa lettura profili
    const { data: profili, error: profError } = await supabase
      .from('profili')
      .select('id, nome, ruolo')
      .limit(5)

    // 2. Testa lettura pasti
    const { data: pasti, error: pastiError } = await supabase
      .from('pasti')
      .select('id, tipo_pasto, kcal')
      .limit(5)

    // 3. Testa lettura referti
    const { data: referti, error: refError } = await supabase
      .from('referti')
      .select('id, titolo')
      .limit(5)

    return NextResponse.json({
      status: 'online',
      app: 'HappyDoctor',
      timestamp: new Date().toISOString(),
      database: {
        connected: !profError && !pastiError,
        profiliCount: profili?.length || 0,
        profili: profili || [],
        pastiCount: pasti?.length || 0,
        refertiCount: referti?.length || 0,
        errors: {
          profili: profError?.message || null,
          pasti: pastiError?.message || null,
          referti: refError?.message || null
        }
      }
    })
  } catch (e: any) {
    return NextResponse.json({
      status: 'error',
      message: e.message
    }, { status: 500 })
  }
}
