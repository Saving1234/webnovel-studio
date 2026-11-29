import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { navigate, usePath } from '../hooks/usePath.js'
import { toggleTheme, useTheme } from '../hooks/useTheme.js'
import Link from './Link.jsx'

const NAV = [
  { to: '/genres', label: '장르 리포트' },
  { to: '/studio', label: '집필실' },
  { to: '/manuscript', label: '원고 저장소' },
  { to: '/novels', label: '내 작품' },
  { to: '/publishers', label: '투고 출판사' },
  { to: '/notice', label: '공지사항' },
  { to: '/board', label: '게시판' },
]

function Header() {
  const { user, isAdmin, logout } = useAuth()
  const path = usePath()
  const theme = useTheme()
  const [menuPath, setMenuPath] = useState(null) // 메뉴를 연 화면의 주소
  // 다른 주소로 이동하면 모바일 메뉴는 저절로 닫힙니다.
  const isMenuOpen = menuPath === path

  const handleLogout = () => {
    // 저장하지 않은 글이 있어 이동을 취소하면 로그아웃도 하지 않습니다.
    if (navigate('/')) logout()
  }

  return (
    <header className="site-header">
      <div className="topbar">
        <span>웹소설 작가를 위한 출판 라운지</span>
        <div className="topbar-auth">
          <button type="button" className="text-button" onClick={toggleTheme}>
            {theme === 'dark' ? '☀ 밝은 모드' : '☾ 다크 모드'}
          </button>
          {user ? (
            <>
              <span className="user-chip">
                {isAdmin && <span className="badge badge-admin">운영자</span>}
                <strong>{user.nickname}</strong> 작가님
              </span>
              <button type="button" className="text-button" onClick={handleLogout}>
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link to="/login">로그인</Link>
              <Link to="/signup">회원가입</Link>
            </>
          )}
        </div>
      </div>

      <div className="masthead">
        <Link to="/" className="logo">
          <span className="logo-mark">文</span>
          <span>
            <strong>웹소설 저장소</strong>
            <small>WEBNOVEL ARCHIVE · PUBLISHING</small>
          </span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={isMenuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuPath(isMenuOpen ? null : path)}
        >
          {isMenuOpen ? '닫기' : '메뉴'}
        </button>

        <nav id="main-nav" className={`main-nav ${isMenuOpen ? 'is-open' : ''}`} aria-label="주 메뉴">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} activeMatch={item.to}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}

export default Header
