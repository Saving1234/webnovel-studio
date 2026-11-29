import { countChars, formatDateTime } from '../lib/format.js'
import Link from './Link.jsx'

// 폴더 안의 파일 목록. 파일마다 주소(/studio/폴더id/파일id)가 다릅니다.
function SavedList({ folderId, files, onRemove }) {
  if (files.length === 0) {
    return <p className="empty">아직 파일이 없습니다. ‘새 파일’이나 ‘파일 가져오기’로 추가해보세요.</p>
  }

  return (
    <ul className="file-list">
      {[...files]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((file) => (
          <li key={file.id}>
            <Link to={`/studio/${folderId}/${file.id}`} className="file-link">
              <strong>{file.name}</strong>
              <span>
                {countChars(file.content).withSpaces.toLocaleString()}자 · 수정 {formatDateTime(file.updatedAt)}
              </span>
            </Link>
            <button type="button" className="text-button danger" onClick={() => onRemove(file)}>
              삭제
            </button>
          </li>
        ))}
    </ul>
  )
}

export default SavedList
