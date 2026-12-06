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
      .select('*')
      .eq('auth_user_id', user.id)
      .single()

    if (profiloError || !profilo) {
      return NextResponse.json({ error: 'Profilo non trovato' }, { status: 404 })
    }

    const body = await request.json()
    const { message, data_corrente } = body
    const dataOggi = data_corrente || new Date().toISOString().split('T')[0]

    const { data: apiData } = await supabase
      .from('api_keys')
      .select('chiave_cifrata, modello_preferito')
      .eq('profilo_id', profilo.id)
      .eq('provider', 'openrouter')
      .single()

    if (!apiData || !apiData.chiave_cifrata) {
      return NextResponse.json({
        success: false,
        error: 'Chiave API OpenRouter non configurata.'
      }, { status: 400 })
    }

    const openRouterKey = decryptApiKey(apiData.chiave_cifrata)
    const modelloUsato = apiData.modello_preferito || 'anthropic/claude-3.5-sonnet'

    const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + openRouterKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelloUsato,
        messages: [
          { role: 'system', content: 'Sei un assistente nutrizionale.' },
          { role: 'user', content: message }
        ],
        temperature: 0.3
      })
    })

    const openRouterData = await openRouterRes.json()
    const aiContent = openRouterData.choices?.[0]?.message?.content || 'Risposta generata.'

    return NextResponse.json({
      success: true,
      message: aiContent,
      azione_eseguita: 'NESSUNA'
    })

  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
