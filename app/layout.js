import './globals.css'

export const metadata = {
  title: 'Encuesta de Satisfacción — Dental Medrano Training',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
