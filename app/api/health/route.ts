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

    // 2. Testa lettura diario giornaliero
    const { data: diario, error: diarioError } = await supabase
      .from('diario_giornaliero')
      .select('id, data, kcal')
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
        connected: !profError && !diarioError,
        profiliCount: profili?.length || 0,
        profili: profili || [],
        diarioCount: diario?.length || 0,
        refertiCount: referti?.length || 0,
        errors: {
          profili: profError?.message || null,
          diario: diarioError?.message || null,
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
