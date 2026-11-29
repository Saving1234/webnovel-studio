import { useSyncExternalStore } from 'react'
import { clearSession, getCurrentUser, startSession, subscribeSession } from '../../api/session.js'
import * as usersApi from '../../api/users.js'
import { AuthContext } from './useAuth.js'

// 토큰(JWT) 로그인: api/session.js 참고
async function login({ email, password }) {
  startSession(await usersApi.login({ email, password }))
}

// 가입 응답에는 토큰이 없어서, 가입 직후 같은 정보로 로그인합니다.
async function signup(values) {
  await usersApi.signup(values)
  await login(values)
}

// 로그아웃 API는 서버에 없습니다. 저장한 토큰만 지웁니다.
function logout() {
  clearSession()
}

function AuthProvider({ children }) {
  const user = useSyncExternalStore(subscribeSession, getCurrentUser)
  const value = { user, isAdmin: user?.role === 'ADMIN', login, signup, logout }
  return <AuthContext value={value}>{children}</AuthContext>
}

export default AuthProvider
