import { CHARACTER_FIELDS, DEVELOPMENT_FIELDS } from '../data/genreGuides.js'
import GuideSection from './GuideSection.jsx'

// 장르 리포트 본문: 캐릭터성 / 에피소드 / 전체 플롯 / 전개방식
function CharacterWindow({ genre }) {
  return (
    <div className="report">
      <section className="guide-section market">
        <h3>시장 동향</h3>
        <ul>
          {genre.market.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <GuideSection title="캐릭터성" fields={CHARACTER_FIELDS} values={genre.character} />

      <section className="guide-section">
        <h3>에피소드</h3>
        <ol className="episode-list">
          {genre.episodes.map((episode) => (
            <li key={episode}>{episode}</li>
          ))}
        </ol>
      </section>

      <section className="guide-section">
        <h3>전체 플롯</h3>
        <ol className="plot-timeline">
          {genre.plot.map((step) => (
            <li key={step.range}>
              <span className="plot-range">{step.range}</span>
              <strong>{step.title}</strong>
              <p>{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <GuideSection title="전개방식" fields={DEVELOPMENT_FIELDS} values={genre.development} />
    </div>
  )
}

export default CharacterWindow
