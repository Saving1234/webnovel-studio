import { useState } from 'react'
import CharacterWindow from '../components/CharacterWindow.jsx'
import Link from '../components/Link.jsx'
import PublisherList from '../components/PublisherList.jsx'
import { findGenre, GENRE_GUIDES, genreToMemo } from '../data/genreGuides.js'
import { publishersForTags } from '../data/publishers.js'
import { useAuth } from '../auth/useAuth.js'
import { navigate } from '../hooks/usePath.js'
import { createStudioActions, getStudioStore } from '../stores/studioStore.js'
import NotFoundPage from './NotFoundPage.jsx'

// 장르 리포트 상세 (/genres/{장르id})
function GenreDetailPage({ genreId }) {
  const genre = findGenre(genreId)
  const { user } = useAuth()
  const [message, setMessage] = useState('')

  if (!genre) return <NotFoundPage />

  // 리포트를 집필실 브레인스토밍 폴더에 설정 메모로 복사합니다.
  const copyToStudio = () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/genres/${genre.id}`)}`)
      return
    }
    const store = getStudioStore(user.id)
    let folderId = 'brainstorm'
    const actions = createStudioActions(store)
    if (!store.get().folders.some((folder) => folder.id === folderId)) {
      folderId = actions.addFolder('브레인스토밍')?.id
    }
    const file = folderId && actions.addFile(folderId, `${genre.name} 설정 메모`, genreToMemo(genre))
    if (file) navigate(`/studio/${folderId}/${file.id}`)
    else setMessage('집필실에 저장하지 못했습니다. 브라우저 저장 공간을 확인해주세요.')
  }

  return (
    <section className="page">
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link to="/genres">장르 리포트</Link> / <span>{genre.name}</span>
      </nav>
      <p className="eyebrow">GENRE REPORT</p>
      <h1 className="page-title">{genre.name}</h1>
      <p className="lead">{genre.tagline}</p>

      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={copyToStudio}>
          이 리포트로 집필실에 설정 메모 만들기
        </button>
        {message && (
          <p className="field-error" role="alert">
            {message}
          </p>
        )}
      </div>

      <div className="genre-tabs" role="list">
        {GENRE_GUIDES.map((item) => (
          <Link
            key={item.id}
            to={`/genres/${item.id}`}
            className={`chip ${item.id === genre.id ? 'is-current' : ''}`}
            role="listitem"
          >
            {item.name}
          </Link>
        ))}
      </div>

      <CharacterWindow genre={genre} />

      <section className="guide-section">
        <h3>이 장르를 투고 받는 출판사</h3>
        <p className="muted">
          투고하다에 등록된 투고 진행 장르 기준입니다. 접수 중단 여부는 ‘투고 공지’에서 꼭 확인하세요.
        </p>
        <PublisherList publishers={publishersForTags(genre.publisherTags)} highlight={genre.publisherTags} />
      </section>
    </section>
  )
}

export default GenreDetailPage
