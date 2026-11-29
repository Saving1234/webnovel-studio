import { useState } from 'react'
import { GENRE_LABELS } from '../../api/types.js'
import { ErrorMessage, Loading } from '../components/ApiStatus.jsx'
import Link from '../components/Link.jsx'
import { formatServerDateTime } from '../lib/format.js'

// 코르크보드: 작품의 회차를 인덱스 카드로 훑어봅니다. (회차 목록 API에는 본문이 없어 시놉시스를 보여줍니다)
function Corkboard({ novel, items, loading, error, onRetry, busy, onRename, onRemoveFolder }) {
  const [draftName, setDraftName] = useState(null) // null이면 이름을 바꾸는 중이 아님

  const rename = async (event) => {
    event.preventDefault()
    const clean = draftName.trim()
    if (clean && (await onRename(clean))) setDraftName(null)
  }

  return (
    <section className="ms-cork" aria-label={`${novel.title} 코르크보드`}>
      <div className="ms-cork-head">
        {draftName === null ? (
          <h1>
            {novel.title} <small className="muted small">{GENRE_LABELS[novel.genre]}</small>
          </h1>
        ) : (
          <form className="ms-rename" onSubmit={rename}>
            <input value={draftName} maxLength={200} onChange={(e) => setDraftName(e.target.value)} aria-label="작품 제목" autoFocus />
            <button type="submit" className="ms-button" disabled={busy}>
              확인
            </button>
            <button type="button" className="ms-button" onClick={() => setDraftName(null)}>
              취소
            </button>
          </form>
        )}
        <div className="button-row">
          {draftName === null && (
            <button type="button" className="ms-button" onClick={() => setDraftName(novel.title)}>
              폴더 이름 바꾸기
            </button>
          )}
          <button type="button" className="ms-button ms-danger" onClick={onRemoveFolder} disabled={busy}>
            폴더 삭제
          </button>
        </div>
      </div>

      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={onRetry} />
      {!loading && !error && items.length === 0 && (
        <p className="empty">회차가 없습니다. 위의 ‘새 문서’를 눌러 시작하세요.</p>
      )}
      <ul className="ms-cards">
        {items.map((item) => (
          <li key={item.id}>
            <Link to={`/manuscript/${novel.id}/${item.id}`} className="ms-card">
              <strong>
                {item.episodeNo || '?'}화 · {item.title || '제목 없음'}
              </strong>
              <span>{item.synopsis || '시놉시스 없음 (인스펙터에서 작성)'}</span>
              <small>
                {item.isNew
                  ? '서버에 아직 없음'
                  : item.isDirty
                    ? '저장하지 않은 수정 있음'
                    : `저장 ${formatServerDateTime(item.updatedAt)}`}
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Corkboard
