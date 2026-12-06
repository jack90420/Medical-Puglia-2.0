import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'
import { encryptApiKey } from '@/app/utils/encryption'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const body = await request.json()
    const { profilo_id, provider, api_key, modello_preferito } = body

    if (!profilo_id || !provider || !api_key) {
      return NextResponse.json({ error: 'Parametri mancanti' }, { status: 400 })
    }

    // Verifica che il profilo appartenga all'utente loggato
    const { data: profilo, error: profError } = await supabase
      .from('profili')
      .select('id')
      .eq('id', profilo_id)
      .eq('auth_user_id', user.id)
      .single()

    if (profError || !profilo) {
      return NextResponse.json({ error: 'Profilo non valido o non autorizzato' }, { status: 403 })
    }

    const chiaveCifrata = encryptApiKey(api_key)

    // Controlla se esiste già una chiave per questo profilo e provider
    const { data: existingKey } = await supabase
      .from('api_keys')
      .select('id')
      .eq('profilo_id', profilo_id)
      .eq('provider', provider)
      .single()

    if (existingKey) {
      await supabase
        .from('api_keys')
        .update({
          chiave_cifrata: chiaveCifrata,
          modello_preferito: modello_preferito || 'anthropic/claude-3.5-sonnet',
          aggiornato_at: new Date().toISOString()
        })
        .eq('id', existingKey.id)
    } else {
      await supabase
        .from('api_keys')
        .insert({
          profilo_id: profilo_id,
          provider: provider,
          chiave_cifrata: chiaveCifrata,
          modello_preferito: modello_preferito || 'anthropic/claude-3.5-sonnet'
        })
    }

    return NextResponse.json({ success: true, message: 'Chiave API salvata con successo.' })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
