import { useEffect } from 'react'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import { usePath } from './hooks/usePath.js'
import ManuscriptPage from './manuscript/ManuscriptPage.jsx'
import NovelRoutes from './novels/NovelPages.jsx'
import BoardPage from './pages/BoardPage.jsx'
import GenreDetailPage from './pages/GenreDetailPage.jsx'
import GuidePage from './pages/GuidePage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NoticePage from './pages/NoticePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import PracticePage from './pages/PracticePage.jsx'
import PublishersPage from './pages/PublishersPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import StudioPage from './pages/StudioPage.jsx'
import './webnovel.css'

const TITLES = {
  genres: '장르 리포트',
  studio: '집필실',
  manuscript: '원고 저장소',
  novels: '내 작품',
  publishers: '투고 출판사',
  notice: '공지사항',
  board: '게시판',
  login: '로그인',
  signup: '회원가입',
  practice: '연습장',
}

// 주소 → 화면. 예) /studio/brainstorm/d-abc → 집필실의 브레인스토밍 폴더 안 파일
function route(segments) {
  const [section, first, second, third] = segments
  if (section === 'novels') return <NovelRoutes segments={segments.slice(1)} />
  if (third !== undefined) return <NotFoundPage />

  switch (section) {
    case undefined:
      return <HomePage />
    case 'genres':
      if (second !== undefined) return <NotFoundPage />
      return first ? <GenreDetailPage genreId={first} /> : <GuidePage />
    case 'studio':
      return <StudioPage folderId={first} fileId={second} />
    case 'manuscript':
      return <ManuscriptPage folderId={first} docId={second} />
    case 'publishers':
      return first ? <NotFoundPage /> : <PublishersPage />
    case 'notice':
      return second ? <NotFoundPage /> : <NoticePage id={first} />
    case 'board':
      return <BoardPage id={first} action={second} />
    case 'login':
      return first ? <NotFoundPage /> : <LoginPage />
    case 'signup':
      return first ? <NotFoundPage /> : <SignupPage />
    case 'practice':
      return first ? (
        <NotFoundPage />
      ) : (
        <section className="page">
          <PracticePage />
        </section>
      )
    default:
      return <NotFoundPage />
  }
}

function splitPath(path) {
  try {
    return path.split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    return ['__invalid__']
  }
}

function WebNovelApp() {
  const path = usePath()
  const segments = splitPath(path)
  const section = segments[0]

  useEffect(() => {
    const title = TITLES[section]
    document.title = title ? `${title} | 웹소설 저장소` : '웹소설 저장소'
  }, [section])

  return (
    <div className="webnovel">
      <a href="#content" className="skip-link">
        본문 바로가기
      </a>
      <Header />
      <main id="content" className="container">
        {route(segments)}
      </main>
      <Footer />
    </div>
  )
}

export default WebNovelApp
