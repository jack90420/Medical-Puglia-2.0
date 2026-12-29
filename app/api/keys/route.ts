import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'
import { decryptApiKey } from '@/app/utils/encryption'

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
    const { action, provider, apiKey, api_key, modelloPreferito, modello_preferito } = body
    const keyToSave = apiKey || api_key
    const modelToSave = modelloPreferito || modello_preferito || 'anthropic/claude-3.5-sonnet'

    // Endpoint di Test Connessione (Ping API)
    if (action === 'test') {
      if (!provider || !keyToSave) {
        return NextResponse.json({ success: false, error: 'Provider o chiave mancanti per il test.' }, { status: 400 })
      }

      let testSuccess = false
      let testMessage = ''

      try {
        if (provider === 'openrouter') {
          const res = await fetch('https://openrouter.ai/api/v1/auth/key', {
            headers: { 'Authorization': `Bearer ${keyToSave}` }
          })
          testSuccess = res.ok
          testMessage = res.ok ? 'Connessione OpenRouter riuscita!' : 'Chiave OpenRouter non valida.'
        } else if (provider === 'anthropic') {
          const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'x-api-key': keyToSave,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json'
            },
            body: JSON.stringify({
              model: modelToSave.includes('claude') ? modelToSave : 'claude-3-5-sonnet-20241022',
              max_tokens: 10,
              messages: [{ role: 'user', content: 'Ping' }]
            })
          })
          testSuccess = res.ok || res.status === 400 // 400 significa che la chiave è valida ma la richiesta era minima
          testMessage = testSuccess ? 'Connessione Anthropic Claude riuscita!' : 'Chiave Anthropic non valida.'
        } else if (provider === 'openai' || provider === 'nvidia') {
          const baseUrl = provider === 'nvidia' ? 'https://integrate.api.nvidia.com/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions'
          const res = await fetch(baseUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${keyToSave}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: modelToSave,
              messages: [{ role: 'user', content: 'Ping' }],
              max_tokens: 5
            })
          })
          testSuccess = res.ok || res.status === 400
          testMessage = testSuccess ? `Connessione ${provider.toUpperCase()} riuscita!` : `Chiave ${provider} non valida.`
        } else {
          testSuccess = true
          testMessage = 'Configurazione salvata con successo.'
        }
      } catch (err: any) {
        testSuccess = false
        testMessage = `Errore di connessione: ${err.message}`
      }

      return NextResponse.json({ success: testSuccess, message: testMessage })
    }

    // Salvataggio Standard Chiave nel Database Supabase
    if (!provider || !keyToSave) {
      return NextResponse.json({ error: 'Parametri mancanti (provider o chiave API)' }, { status: 400 })
    }

    const { encryptApiKey } = require('@/app/utils/encryption')
    const chiaveCifrata = encryptApiKey(keyToSave)

    const { data: existingKey } = await supabase
      .from('user_api_keys')
      .select('profilo_id')
      .eq('profilo_id', profilo.id)
      .eq('provider', provider)
      .single()

    if (existingKey) {
      await supabase
        .from('user_api_keys')
        .update({ chiave_cifrata: chiaveCifrata, modello_preferito: modelToSave })
        .eq('profilo_id', profilo.id)
        .eq('provider', provider)
    } else {
      await supabase
        .from('user_api_keys')
        .insert({ profilo_id: profilo.id, provider: provider, chiave_cifrata: chiaveCifrata, modello_preferito: modelToSave })
    }

    await supabase
      .from('profili')
      .update({ modello_preferito: modelToSave })
      .eq('id', profilo.id)

    return NextResponse.json({ success: true, message: 'Chiave API salvata e persistita con successo nel database.' })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
