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
        error: 'Chiave API non configurata. Vai nelle Impostazioni per inserire la tua chiave OpenRouter o collegare Antigravity.'
      }, { status: 400 })
    }

    const apiKey = decryptApiKey(apiData.chiave_cifrata)
    let modelloUsato = apiData.modello_preferito || 'anthropic/claude-3.5-sonnet'

    // Normalizzazione modello per OpenRouter
    if (modelloUsato.includes('antigravity') || modelloUsato.includes('claude-5')) {
      modelloUsato = 'anthropic/claude-3.5-sonnet'
    }

    const apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions'

    const systemPrompt = `Sei l'assistente nutrizionale personale intelligente di Medical Puglia 2.0.
Analizza la richiesta dell'utente e rispondi ESCLUSIVAMENTE in formato JSON valido (senza markdown extra se non necessario) con questa struttura:
{
  "risposta_testo": "Messaggio empatico di risposta all'utente con il riepilogo e i calcoli nutrizionali stimati",
  "azione": "AGGIUNGI_PASTO" | "AGGIUNGI_PESO" | "NESSUNA",
  "dati_pasto": {
    "tipo_pasto": "colazione" | "pranzo" | "cena" | "snack",
    "descrizione": "Descrizione dettagliata del cibo",
    "kcal": 0,
    "proteine_g": 0,
    "carboidrati_g": 0,
    "grassi_g": 0
  },
  "dati_peso": {
    "peso_kg": 0
  }
}

REGOLE IMPORTANTI:
1. Se l'utente descrive un pasto o un alimento consumato, imposta "azione" a "AGGIUNGI_PASTO", stima accuratamente calorie (kcal), proteine, carboidrati e grassi in base alle grammature o alle quantità indicate (o stimate realisticamente se non specificate), e scegli il tipo di pasto appropriato in base all'orario o al contesto ("colazione", "pranzo", "cena", "snack").
2. Se l'utente indica il proprio peso (es. "peso 72.5 kg" o "peso oggi 73"), imposta "azione" a "AGGIUNGI_PESO" e compila "dati_peso".
3. Per qualsiasi altra domanda, imposta "azione" a "NESSUNA" e rispondi cordialmente in "risposta_testo".
4. Restituisci SOLO JSON puro.`

    const aiRes = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'HTTP-Referer': 'https://medical-puglia-app.vercel.app',
        'X-Title': 'Medical Puglia Diario AI',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelloUsato,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        temperature: 0.3
      })
    })

    const aiData = await aiRes.json()

    if (!aiRes.ok) {
      return NextResponse.json({
        success: false,
        error: aiData.error?.message || 'Errore nella comunicazione con il provider AI tramite OpenRouter.'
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

    // Esecuzione azione sul Database Supabase se richiesta
    if (parsedResponse.azione === 'AGGIUNGI_PASTO' && parsedResponse.dati_pasto) {
      const p = parsedResponse.dati_pasto
      await supabase.from('diario_giornaliero').insert({
        profilo_id: profilo.id,
        data: dataOggi,
        tipo_pasto: p.tipo_pasto || 'pranzo',
        descrizione: p.descrizione || message,
        kcal: p.kcal || 0,
        proteine_g: p.proteine_g || 0,
        carboidrati_g: p.carboidrati_g || 0,
        grassi_g: p.grassi_g || 0,
        stimato: true
      })
    } else if (parsedResponse.azione === 'AGGIUNGI_PESO' && parsedResponse.dati_peso?.peso_kg) {
      await supabase.from('pesate').insert({
        profilo_id: profilo.id,
        data: dataOggi,
        peso_kg: parsedResponse.dati_peso.peso_kg
      })
    }

    // Salvataggio dei messaggi nella chat history se la tabella esiste
    try {
      await supabase.from('chat_messages').insert([
        { profilo_id: profilo.id, data: dataOggi, ruolo: 'user', contenuto: message },
        { profilo_id: profilo.id, data: dataOggi, ruolo: 'assistant', contenuto: parsedResponse.risposta_testo || 'Operazione completata.' }
      ])
    } catch (err) {
      // Tabella chat_messages opzionale o in fase di migrazione
    }

    return NextResponse.json({
      success: true,
      message: parsedResponse.risposta_testo || 'Operazione completata con successo.',
      azione_eseguita: parsedResponse.azione || 'NESSUNA'
    })

  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
