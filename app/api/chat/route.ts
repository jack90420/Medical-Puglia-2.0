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
      .from('user_api_keys')
      .select('chiave_cifrata, modello_preferito')
      .eq('profilo_id', profilo.id)
      .single()

    if (!apiData || !apiData.chiave_cifrata) {
      return NextResponse.json({
        success: false,
        error: 'Chiave API non configurata. Vai nelle Impostazioni per inserire la tua chiave.'
      }, { status: 400 })
    }

    const apiKey = decryptApiKey(apiData.chiave_cifrata)
    const modelloUsato = apiData.modello_preferito || 'anthropic/claude-3.5-sonnet'

    // Se il modello o la chiave fanno riferimento ad Antygravity / OpenRouter
    const apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions'

    const aiRes = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'HTTP-Referer': 'https://medical-puglia-app.vercel.app',
        'X-Title': 'Medical Puglia Diario AI',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelloUsato.replace('antygravity/', 'anthropic/'),
        messages: [
          { role: 'system', content: 'Sei un assistente nutrizionale personale intelligente ed empatico. Rispondi in formato JSON valido con {"risposta_testo": "...", "azione": "NESSUNA"}.' },
          { role: 'user', content: message }
        ],
        temperature: 0.3
      })
    })

    const aiData = await aiRes.json()

    if (!aiRes.ok) {
      return NextResponse.json({
        success: false,
        error: aiData.error?.message || 'Chiave API non valida o errore del provider AI.'
      }, { status: 500 })
    }

    const aiContent = aiData.choices?.[0]?.message?.content || '{}'

    let parsedResponse: any = {}
    try {
      const cleanContent = aiContent.replace(/```json/g, '').replace(/```/g, '').trim()
      parsedResponse = JSON.parse(cleanContent)
    } catch (e) {
      parsedResponse = {
        risposta_testo: aiContent,
        azione: 'NESSUNA'
      }
    }

    return NextResponse.json({
      success: true,
      message: parsedResponse.risposta_testo || 'Operazione completata.',
      azione_eseguita: parsedResponse.azione || 'NESSUNA'
    })

  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
