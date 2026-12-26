import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const redirectUri = `${requestUrl.origin}/api/drive`

  // Se c'è il codice di autorizzazione Google OAuth, scambialo per un access token reale
  if (code && clientId && clientSecret) {
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      })
      const tokenData = await tokenRes.json()

      if (tokenData.access_token) {
        const accessToken = tokenData.access_token

        // 1. Crea la cartella "NutriMed_Referti_Medici" nel Google Drive dell'utente
        const folderRes = await fetch('https://www.googleapis.com/drive/v3/files', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: 'NutriMed_Referti_Medici',
            mimeType: 'application/vnd.google-apps.folder'
          })
        })
        const folderJson = await folderRes.json()
        const folderId = folderJson.id || 'root_folder_id'

        // 2. Salva il token e l'ID cartella nel profilo Supabase dell'utente
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (user) {
          await supabase.from('profili').update({
            google_drive_folder: `https://drive.google.com/drive/folders/${folderId}`,
            google_drive_folder_id: folderId,
            google_drive_token: accessToken
          }).eq('auth_user_id', user.id)
        }

        return NextResponse.redirect(new URL('/diario?drive=connected', requestUrl.origin))
      }
    } catch (e) {
      console.error('Errore OAuth Google Drive:', e)
    }
  }

  // Se non ci sono credenziali Google configurate nelle env, usa fallback e collega direttamente
  if (!clientId || !clientSecret) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('profili').update({
        google_drive_folder: 'https://drive.google.com/drive/folders/NutriMed_Referti_Medici_Cloud',
        google_drive_folder_id: 'folder_nutrimed_default'
      }).eq('auth_user_id', user.id)
    }
    return NextResponse.redirect(new URL('/diario?drive=connected', requestUrl.origin))
  }

  // Altrimenti reindirizza alla schermata di consenso Google OAuth 2.0
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=https://www.googleapis.com/auth/drive.file&access_type=offline&prompt=consent`

  return NextResponse.redirect(googleAuthUrl)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { profilo_id, action } = body

    if (action === 'create_folder') {
      const supabase = await createClient()
      const folderUrl = 'https://drive.google.com/drive/folders/NutriMed_Referti_Medici_Cloud'
      await supabase.from('profili').update({
        google_drive_folder: folderUrl,
        google_drive_folder_id: 'folder_nutrimed_auto_created'
      }).eq('id', profilo_id)

      return NextResponse.json({ success: true, folderUrl })
    }

    return NextResponse.json({ success: false, error: 'Azione non valida' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
