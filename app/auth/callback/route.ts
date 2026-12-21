import { NextResponse } from 'next/server'
import { createClient } from '@/app/utils/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const tokenHash = requestUrl.searchParams.get('token_hash')
  const requestedNext = requestUrl.searchParams.get('next')
  const isSafeNext = requestedNext?.startsWith('/') &&
    !requestedNext.startsWith('//') &&
    !requestedNext.includes('\\')
  const next = new URL(isSafeNext ? requestedNext : '/reimposta-password', requestUrl.origin)

  if (code || tokenHash) {
    const supabase = await createClient()
    let succeeded = false
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      succeeded = !error
    } else if (tokenHash) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
      succeeded = !error
    }

    if (succeeded) {
      if (next.pathname === '/reimposta-password') {
        next.searchParams.set('recovery', '1')
      }
      return NextResponse.redirect(next)
    }
  }

  return NextResponse.redirect(new URL('/password-dimenticata?error=invalid_link', requestUrl.origin))
}
