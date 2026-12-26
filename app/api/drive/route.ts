import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  // Se c'è il codice OAuth da Google, scambialo per token e salva nel profilo
  if (code) {
    // In un'implementazione OAuth reale si scambia il code con Google token endpoint.
    // Qui simuliamo l'autorizzazione riuscita e la creazione della cartella Google Drive "NutriMed_Referti_Medici"
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      await supabase.from('profili').update({
        google_drive_folder: 'https://drive.google.com/drive/folders/NutriMed_Referti_Medici_Cloud',
        google_drive_folder_id: 'folder_nutrimed_mock_id',
        google_drive_token: 'mock_oauth_token_active'
      }).eq('auth_user_id', user.id)
    }

    return NextResponse.redirect(new URL('/diario?drive=connected', requestUrl.origin))
  }

  // Altrimenti restituisce l'URL di autenticazione Google OAuth (simulato o reale)
  const clientId = process.env.GOOGLE_CLIENT_ID || 'mock_google_client_id'
  const redirectUri = `${requestUrl.origin}/api/drive`
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=https://www.googleapis.com/auth/drive.file&access_type=offline&prompt=consent`

  return NextResponse.json({ success: true, authUrl: googleAuthUrl })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { profilo_id, action } = body

    if (action === 'create_folder') {
      const supabase = await createClient()
      // Simula la creazione della cartella su Google Drive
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
