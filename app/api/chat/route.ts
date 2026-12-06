import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'
import { decryptApiKey } from '@/app/utils/encryption'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    // Trova il profilo associato all'utente
    const { data: profilo, error: profiloError } = await supabase
      .from('profili')
      .select('*')
      .eq('auth_user_id', user.id)
      .single()

    if (profiloError || !profilo) {
      return NextResponse.json({ error: 'Profilo non trovato o non collegato' }, { status: 404 })
    }

    const body = await request.json()
    const { message, data_corrente } = body
    const dataOggi = data_corrente || new Date().toISOString().split('T')[0]

    // Carica API key OpenRouter cifrata
    const { data: apiData } = await supabase
      .from('api_keys')
      .select('chiave_cifrata, modello_preferito')
      .eq('profilo_id', profilo.id)
      .eq('provider', 'openrouter')
      .single()

    if (!apiData || !apiData.chiave_cifrata) {
      return NextResponse.json({
        success: false,
        error: 'Chiave API OpenRouter non configurata. Vai nelle Impostazioni per inserire la tua chiave.'
      }, { status: 400 })
    }

    const openRouterKey = decryptApiKey(apiData.chiave_cifrata)
    const modelloUsato = apiData.modello_preferito || 'anthropic/claude-3.5-sonnet'

    // Carica i pasti di oggi per dare contesto all'AI
    const { data: pastiOggi } = await supabase
      .from('pasti')
      .select('*')
      .eq('profilo_id', profilo.id)
      .eq('data', dataOggi)

    // Carica storico pesate recenti
    const { data: pesateRecenti } = await supabase
      .from('pesate')
      .select('*')
      .eq('profilo_id', profilo.id)
      .order('data', { ascending: false })
      .limit(5)

    const riepilogoPasti = pastiOggi && pastiOggi.length > 0
      ? pastiOggi.map((p: any) => `- ${p.tipo_pasto}: ${p.descrizione} (${p.kcal} kcal, P: ${p.proteine_g}g, C: ${p.carboidrati_g}g, G: ${p.grassi_g}g)`).join('\n')
      : 'Nessun pasto registrato oggi.'

    const riepilogoPeso = pesateRecenti && pesateRecenti.length > 0
      ? pesateRecenti.map((pe: any) => `- ${pe.data}: ${pe.peso_kg} kg`).join('\n')
      : 'Nessuna pesata recente.'

    // Se il messaggio è "chiudi giornata", facciamo un'analisi riassuntiva
    let promptUtente = message
    if (message.toLowerCase().includes('chiudi giornata')) {
      promptUtente = `L'utente vuole chiudere la giornata di oggi (${dataOggi}). Fagli un feedback nutrizionale dettagliato e incoraggiante basato sui pasti registrati e sui suoi obiettivi calorici (${profilo.obiettivo_kcal_max} kcal max). Restituisci un JSON con la risposta formattata.`
    }

    const systemPrompt = `Sei un assistente nutrizionale personale intelligente, empatico e professionale.
Il tuo utente si chiama ${profilo.nome || 'Paziente'}.
Dati utente:
- Sesso: ${profilo.sesso || 'N/D'}
- Altezza: ${profilo.altezza_cm || 'N/D'} cm
- Peso attuale: ${profilo.peso_attuale_kg || 'N/D'} kg
- Obiettivo peso: ${profilo.peso_obiettivo_kg || 'N/D'} kg (${profilo.obiettivo_peso || 'mantenere'})
- Target calorico giornaliero: ${profilo.obiettivo_kcal_min || 1800} - ${profilo.obiettivo_kcal_max || 2200} kcal
- Target proteine min: ${profilo.obiettivo_proteine_min || 120} g

Pasti registrati oggi (${dataOggi}):
${riepilogoPasti}

Ultime pesate:
${riepilogoPeso}

REGOLE FONDAMENTALI PER LE RISPOSTE:
1. Se l'utente descrive un pasto (es. "ho mangiato 150g di pasta al ragù e una fetta di torta"), devi stimare accuratamente le calorie (kcal), proteine (g), carboidrati (g) e grassi (g).
2. Se l'utente registra un peso (es. "peso 74.2" o "oggi peso 73kg"), riconosci il valore numerico.
3. Rispondi SEMPRE in formato JSON valido con questa struttura esatta:
{
  "risposta_testo": "Il tuo messaggio discorsivo, consigli, feedback o stime per l'utente in markdown",
  "azione": "NESSUNA" | "AGGIUNGI_PASTO" | "REGISTRA_PESO",
  "dati_azione": {
    "tipo_pasto": "colazione" | "pranzo" | "cena" | "snack",
    "descrizione": "nome cibo",
    "kcal": 0,
    "proteine_g": 0,
    "carboidrati_g": 0,
    "grassi_g": 0,
    "peso_kg": 0,
    "massa_grassa_pct": 0
  }
}
Non includere markdown ```json ... ``` attorno al JSON, restituisci solo l'oggetto JSON grezzo.`

    // Chiamata a OpenRouter
    const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openRouterKey}`,
        'HTTP-Referer': 'https://medical-puglia-2.vercel.app',
        'X-Title': 'Medical Puglia Diario AI',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelloUsato,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: promptUtente }
        ],
        temperature: 0.3
      })
    })

    const openRouterData = await openRouterRes.json()

    if (!openRouterRes.ok) {
      return NextResponse.json({
        success: false,
        error: openRouterData.error?.message || 'Errore nella risposta da OpenRouter'
      }, { status: 500 })
    }

    const aiContent = openRouterData.choices?.[0]?.message?.content || '{}'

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

    // Se l'AI ha rilevato un pasto da aggiungere
    if (parsedResponse.azione === 'AGGIUNGI_PASTO' && parsedResponse.dati_azione) {
      const d = parsedResponse.dati_azione
      await supabase.from('pasti').insert({
        profilo_id: profilo.id,
        data: dataOggi,
        tipo_pasto: d.tipo_pasto || 'pranzo',
        descrizione: d.descrizione || 'Alimento stimato da AI',
        kcal: Number(d.kcal) || 0,
        proteine_g: Number(d.proteine_g) || 0,
        carboidrati_g: Number(d.carboidrati_g) || 0,
        grassi_g: Number(d.grassi_g) || 0,
        stimato: true
      })
    }

    // Se l'AI ha rilevato una pesata da registrare
    if (parsedResponse.azione === 'REGISTRA_PESO' && parsedResponse.dati_azione) {
      const d = parsedResponse.dati_azione
      if (d.peso_kg && d.peso_kg > 0) {
        await supabase.from('pesate').insert({
          profilo_id: profilo.id,
          data: dataOggi,
          peso_kg: Number(d.peso_kg),
          massa_grassa_pct: d.massa_grassa_pct ? Number(d.massa_grassa_pct) : null,
          fonte: 'chat_ai'
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: parsedResponse.risposta_testo || 'Operazione completata.',
      azione_eseguita: parsedResponse.azione
    })

  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
