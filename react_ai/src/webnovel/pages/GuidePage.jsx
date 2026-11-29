import Link from '../components/Link.jsx'
import { GENRE_GUIDES } from '../data/genreGuides.js'

// 장르 리포트 목록 (/genres)
function GuidePage() {
  return (
    <section className="page">
      <p className="eyebrow">GENRE REPORT</p>
      <h1 className="page-title">장르 리포트</h1>
      <p className="lead">장르를 고르면 지금 시장에서 통하는 캐릭터성·에피소드·전체 플롯·전개방식을 보여드립니다.</p>

      <ul className="genre-grid large">
        {GENRE_GUIDES.map((genre) => (
          <li key={genre.id}>
            <Link to={`/genres/${genre.id}`} className="genre-card">
              <strong>{genre.name}</strong>
              <span>{genre.tagline}</span>
              <small>{genre.aliases.join(' · ')}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default GuidePage
