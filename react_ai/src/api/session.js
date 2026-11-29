// 로그인 세션 저장소: 서버가 준 accessToken(JWT)과 화면에 필요한 사용자 정보.
// 토큰은 1시간(expiresIn) 뒤 만료되고 갱신 API가 없으므로, 만료되면 로그아웃 처리합니다.
// localStorage에 두므로 브라우저를 닫아도 만료 전까지 로그인이 유지됩니다.

const KEY = 'wn-session'
const OLD_KEY = 'wn-current-user' // 예전 임시 방식(userId만 저장). 토큰이 없어 쓸 수 없으므로 지웁니다.
const listeners = new Set()
let session = null // { token, expiresAt, user: { id, nickname, email, role } }
let expiryTimer = null

function isValid(value) {
  return (
    typeof value?.token === 'string' &&
    Number.isFinite(value.expiresAt) &&
    value.expiresAt > Date.now() &&
    Number.isInteger(value.user?.id) &&
    typeof value.user.nickname === 'string'
  )
}

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY))
    return isValid(value) ? value : null
  } catch {
    return null
  }
}

function write() {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session))
    else localStorage.removeItem(KEY)
  } catch {
    // 저장할 수 없는 환경이면 새로고침 전까지만 로그인 상태를 유지합니다.
  }
}

// 만료 시각이 되면 자동으로 로그아웃합니다.
function scheduleExpiry() {
  clearTimeout(expiryTimer)
  if (!session) return
  // setTimeout 최대값(약 24.8일)을 넘지 않게 합니다.
  const delay = Math.min(session.expiresAt - Date.now(), 2 ** 31 - 1)
  expiryTimer = setTimeout(() => clearSession(), Math.max(delay, 0))
}

function emit() {
  listeners.forEach((listener) => listener())
}

function apply(next) {
  session = next
  scheduleExpiry()
  emit()
}

try {
  localStorage.removeItem(OLD_KEY)
} catch {
  // 무시
}
apply(read())

/** 현재 사용자 { id, nickname, email, role } 또는 null */
export const getCurrentUser = () => session?.user ?? null

/** 만료되지 않은 토큰 또는 null */
export function getToken() {
  if (session && session.expiresAt <= Date.now()) clearSession()
  return session?.token ?? null
}

/** POST /api/users/login 응답(LoginResponse)으로 로그인 상태를 만듭니다. */
export function startSession({ accessToken, expiresIn, user }) {
  const { id, nickname, email, role } = user
  apply({ token: accessToken, expiresAt: Date.now() + expiresIn * 1000, user: { id, nickname, email, role } })
  write()
}

/** 닉네임 변경 등으로 바뀐 사용자 정보(UserResponse)만 갱신합니다. */
export function updateSessionUser({ id, nickname, email, role }) {
  if (!session) return
  apply({ ...session, user: { id, nickname, email, role } })
  write()
}

/** 로그아웃 / 토큰 만료 / 서버가 401을 준 경우 */
export function clearSession() {
  if (!session) return
  apply(null)
  write()
}

export function subscribeSession(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// 다른 탭의 로그인/로그아웃도 반영합니다.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return
  apply(read())
})
