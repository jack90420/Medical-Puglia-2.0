'use client'

import { useEffect } from 'react'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'

export function CapacitorNativeBridge() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const urlListener = App.addListener('appUrlOpen', ({ url }) => {
      const target = new URL(url)
      if (target.origin === window.location.origin) {
        window.location.assign(`${target.pathname}${target.search}${target.hash}`)
      }
    })

    const openExternalLinks = (event: MouseEvent) => {
      const clicked = event.target
      if (!(clicked instanceof Element)) return

      const anchor = clicked.closest('a')
      if (!(anchor instanceof HTMLAnchorElement)) return

      const target = new URL(anchor.href)
      if (!['http:', 'https:'].includes(target.protocol) || target.origin === window.location.origin) return

      event.preventDefault()
      void Browser.open({ url: target.href }).catch(error => {
        console.error('Unable to open external link', error)
      })
    }

    document.addEventListener('click', openExternalLinks)
    return () => {
      document.removeEventListener('click', openExternalLinks)
      void urlListener.then(listener => listener.remove())
    }
  }, [])

  return null
}
