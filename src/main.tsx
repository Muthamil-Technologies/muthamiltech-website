import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth'
import { isJapanOne } from './lib/brand'
import { loadPublishedContent } from './lib/remoteContent'

if (isJapanOne) {
  // The page's own title comes from the server (netlify/edge-functions/japanone-meta.ts).
  if (!document.title.includes('JapanOne')) document.title = 'JapanOne | Gateway to Japan: learn, travel, work'
  document.querySelector('link[rel="icon"]')?.setAttribute('href', '/japanone_logo_64.png')
  const apple = document.createElement('link')
  apple.rel = 'apple-touch-icon'
  apple.href = '/japanone_logo_180.png'
  document.head.appendChild(apple)
  // Guides and the daily kanji published after this build (never blocks for long).
  await loadPublishedContent()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
