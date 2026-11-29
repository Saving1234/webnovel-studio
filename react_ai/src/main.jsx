import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AuthProvider from './webnovel/auth/AuthProvider.jsx'
import WebNovelApp from './webnovel/WebNovelApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <WebNovelApp />
    </AuthProvider>
  </StrictMode>,
)
