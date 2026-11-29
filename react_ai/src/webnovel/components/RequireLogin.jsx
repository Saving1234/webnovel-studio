import { useEffect } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { currentPathWithSearch, navigate } from '../hooks/usePath.js'

// 로그인(또는 운영자)이 필요한 화면을 감쌉니다.
// 로그인하지 않았으면 로그인 화면으로 보내고, 로그인 뒤 원래 주소로 돌아옵니다.
function RequireLogin({ admin = false, children }) {
  const { user, isAdmin } = useAuth()

  useEffect(() => {
    // StrictMode는 effect를 두 번 실행하므로, 이미 로그인 화면으로 바뀐 뒤에는 다시 보내지 않습니다.
    if (user || window.location.pathname === '/login') return
    navigate(`/login?next=${encodeURIComponent(currentPathWithSearch())}`, { replace: true })
  }, [user])

  if (!user) return null

  if (admin && !isAdmin) {
    return (
      <section className="gate">
        <h2>운영자 전용 메뉴입니다</h2>
        <p>공지사항 작성은 운영자 계정으로 로그인해야 합니다.</p>
      </section>
    )
  }

  return children
}

export default RequireLogin
