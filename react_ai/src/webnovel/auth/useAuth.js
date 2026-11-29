import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** { user: { id, nickname, role } | null, isAdmin, login, signup, logout } */
export const useAuth = () => useContext(AuthContext)
