import React, { useEffect, useState } from 'react'
import { X, FileText, Download } from 'lucide-react'

const PDF_PREVIEW_EVENT = 'chendur:pdf-preview'

/** Open a PDF (blob URL) in the global full-screen in-app viewer. */
export function openPdfPreview(url, title = 'Document', filename = '') {
  if (!url) return
  window.dispatchEvent(new CustomEvent(PDF_PREVIEW_EVENT, { detail: { url, title, filename } }))
}

/** Global full-screen PDF viewer. Mount once at app root. */
export default function PdfPreview() {
  const [doc, setDoc] = useState(null)

  useEffect(() => {
    const onOpen = (e) => setDoc(e.detail || null)
    window.addEventListener(PDF_PREVIEW_EVENT, onOpen)
    return () => window.removeEventListener(PDF_PREVIEW_EVENT, onOpen)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setDoc(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!doc) return null

  const close = () => setDoc(null)
  const download = () => {
    const a = document.createElement('a')
    a.href = doc.url
    a.download = doc.filename || `${(doc.title || 'document').replace(/[^A-Za-z0-9._-]+/g, '-')}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex flex-col p-2 sm:p-4 no-print">
      <div className="bg-white rounded-2xl shadow-2xl flex flex-col flex-1 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#B3261E] to-[#F2544B] text-white">
          <FileText className="w-4 h-4 shrink-0" />
          <span className="text-xs font-bold truncate">{doc.title || 'PDF Preview'}</span>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={download} title="Download PDF" className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> Download
            </button>
            <button onClick={close} title="Close" className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <iframe
          title={doc.title || 'PDF'}
          src={`${doc.url}#view=FitH`}
          className="flex-1 w-full bg-[#F5F5F7] border-0"
        />
      </div>
    </div>
  )
}
