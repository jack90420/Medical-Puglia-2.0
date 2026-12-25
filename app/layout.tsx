import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { CapacitorNativeBridge } from './components/CapacitorNativeBridge'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'NutriMed AI - Diario Alimentare & Clinico',
  description: 'App nutrizionale avanzata con intelligenza artificiale e supporto medico',
  manifest: '/manifest.json',
  themeColor: '#0f172a',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="it">
      <body className={inter.className}>
        <CapacitorNativeBridge />
        {children}
      </body>
    </html>
  )
}
