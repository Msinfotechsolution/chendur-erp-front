import { useToast as useErpToast } from '../../../context/ToastContext'

export function useToast() {
  const t = useErpToast()
  return {
    addToast: (msg, type = 'success') => {
      if (type === 'error') t.error(msg)
      else if (type === 'warn') t.warn(msg)
      else t.success(msg)
    },
  }
}

export function ToastProvider({ children }) {
  return children
}

export default useToast
