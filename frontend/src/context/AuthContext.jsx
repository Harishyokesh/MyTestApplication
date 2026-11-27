import { createContext, useContext, useState } from 'react'
import { loginApi } from '../api/authApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('exam_portal_user')
    return saved ? JSON.parse(saved) : null
  })

  const login = async (email, password) => {
    const data = await loginApi(email, password)
    localStorage.setItem('exam_portal_token', data.access_token)
    localStorage.setItem('exam_portal_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    localStorage.removeItem('exam_portal_token')
    localStorage.removeItem('exam_portal_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
