import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'
import { encryptApiKey } from '@/app/utils/encryption'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const { data: profilo, error: profiloError } = await supabase
      .from('profili')
      .select('id')
      .eq('auth_user_id', user.id)
      .single()

    if (profiloError || !profilo) {
      return NextResponse.json({ error: 'Profilo non trovato' }, { status: 404 })
    }

    const body = await request.json()
    const { provider, apiKey, api_key, modelloPreferito, modello_preferito } = body

    const keyToSave = apiKey || api_key
    const modelToSave = modelloPreferito || modello_preferito || 'anthropic/claude-3.5-sonnet'

    if (!provider || !keyToSave) {
      return NextResponse.json({ error: 'Parametri mancanti (provider o chiave API)' }, { status: 400 })
    }

    const chiaveCifrata = encryptApiKey(keyToSave)

    // Controlliamo se esiste già una chiave per questo profilo e provider
    const { data: existingKey } = await supabase
      .from('user_api_keys')
      .select('profilo_id')
      .eq('profilo_id', profilo.id)
      .eq('provider', provider)
      .single()

    if (existingKey) {
      const { error: updateError } = await supabase
        .from('user_api_keys')
        .update({
          chiave_cifrata: chiaveCifrata,
          modello_preferito: modelToSave,
        })
        .eq('profilo_id', profilo.id)
        .eq('provider', provider)

      if (updateError) {
        return NextResponse.json({ success: false, error: updateError.message }, { status: 500 })
      }
    } else {
      const { error: insertError } = await supabase
        .from('user_api_keys')
        .insert({
          profilo_id: profilo.id,
          provider: provider,
          chiave_cifrata: chiaveCifrata,
          modello_preferito: modelToSave
        })

      if (insertError) {
        return NextResponse.json({ success: false, error: insertError.message }, { status: 500 })
      }
    }

    // Aggiorniamo anche il modello preferito nel profilo utente se opportuno
    await supabase
      .from('profili')
      .update({ modello_preferito: modelToSave })
      .eq('id', profilo.id)

    return NextResponse.json({ success: true, message: 'Chiave API salvata con successo.' })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
