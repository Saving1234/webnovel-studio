// 투고하다의 출판사 페이지(투고 링크)와 투고 공지 링크
function PublisherList({ publishers, highlight = [] }) {
  if (publishers.length === 0) return <p className="empty">해당 장르로 투고를 받는 출판사가 없습니다.</p>

  return (
    <ul className="publisher-list">
      {publishers.map((publisher) => (
        <li key={publisher.id} className="publisher-card">
          <strong>{publisher.name}</strong>
          <div className="tag-row">
            {publisher.genres.map((genre) => (
              <span key={genre} className={`tag ${highlight.includes(genre) ? 'is-match' : ''}`}>
                {genre === '전체' ? '전 장르' : genre}
              </span>
            ))}
          </div>
          <div className="publisher-links">
            <a href={publisher.url} target="_blank" rel="noreferrer" className="btn btn-primary btn-small">
              투고하기 ↗
            </a>
            <a href={publisher.noticeUrl} target="_blank" rel="noreferrer" className="btn btn-small">
              투고 공지 ↗
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default PublisherList
