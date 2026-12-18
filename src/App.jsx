import React from 'react'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import AppRoutes from './routes'
import ErrorBoundary from './components/ErrorBoundary'
import PdfPreview from './components/PdfPreview'

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
          <PdfPreview />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
