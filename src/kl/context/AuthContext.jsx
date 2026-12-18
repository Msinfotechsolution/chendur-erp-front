import { useAuth as useErpAuth } from '../../context/AuthContext'

export function useAuth() {
  const ctx = useErpAuth()
  const isAdmin = !!(ctx?.isAdmin || ctx?.isSuperAdmin)
  return {
    ...ctx,
    user: ctx?.user,
    loading: !!ctx?.loading,
    isAdmin,
    isDemo: false,
    logout: ctx?.logout,
  }
}

export default useAuth
