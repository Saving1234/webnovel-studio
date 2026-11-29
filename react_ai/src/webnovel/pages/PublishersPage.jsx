import Link from '../components/Link.jsx'
import PublisherList from '../components/PublisherList.jsx'
import { PUBLISHER_GENRES, PUBLISHERS, publishersForTags, TOOGOHADA_URL } from '../data/publishers.js'
import { navigate, useQuery } from '../hooks/usePath.js'

// 투고 출판사 (/publishers?genre=무협) — 장르 필터도 주소에 남깁니다.
function PublishersPage() {
  const selected = useQuery('genre')
  const genre = PUBLISHER_GENRES.includes(selected) ? selected : null
  const list = genre ? publishersForTags([genre]) : PUBLISHERS

  return (
    <section className="page">
      <p className="eyebrow">SUBMISSION</p>
      <h1 className="page-title">투고 출판사</h1>
      <p className="lead">
        <a href={TOOGOHADA_URL} target="_blank" rel="noreferrer">
          투고하다
        </a>
        에 등록된 출판사의 투고 진행 장르와 투고 링크입니다. (2026.11.27 기준)
      </p>

      <div className="genre-tabs" role="group" aria-label="장르 필터">
        <button type="button" className={`chip ${genre ? '' : 'is-current'}`} onClick={() => navigate('/publishers')}>
          전체
        </button>
        {PUBLISHER_GENRES.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip ${item === genre ? 'is-current' : ''}`}
            aria-pressed={item === genre}
            onClick={() => navigate(`/publishers?genre=${encodeURIComponent(item)}`)}
          >
            {item}
          </button>
        ))}
      </div>

      <p className="muted">
        {genre ? `${genre} 투고 가능` : '전체'} {list.length}곳 · 장르별 작법은{' '}
        <Link to="/genres">장르 리포트</Link>에서 확인하세요.
      </p>
      <PublisherList publishers={list} highlight={genre ? [genre] : []} />
    </section>
  )
}

export default PublishersPage
