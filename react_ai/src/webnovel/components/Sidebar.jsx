import { useState } from 'react'
import Link from './Link.jsx'

// 집필실 왼쪽 폴더 목록. 폴더마다 주소(/studio/폴더id)가 다릅니다.
function Sidebar({ folders, files, currentFolderId, onAddFolder }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) return setError('폴더 이름을 입력해주세요.')
    if (clean.length > 20) return setError('폴더 이름은 20자까지 쓸 수 있습니다.')
    if (folders.some((folder) => folder.name === clean)) return setError('같은 이름의 폴더가 있습니다.')
    if (onAddFolder(clean)) {
      setName('')
      setError('')
    }
  }

  return (
    <aside className="studio-sidebar" aria-label="집필실 폴더">
      <Link to="/studio" className={`studio-home ${currentFolderId ? '' : 'is-current'}`}>
        집필실 전체 보기
      </Link>
      <ul className="folder-list">
        {folders.map((folder) => {
          const count = files.filter((file) => file.folderId === folder.id).length
          return (
            <li key={folder.id}>
              <Link
                to={`/studio/${folder.id}`}
                className={`folder-link ${folder.id === currentFolderId ? 'is-current' : ''}`}
              >
                <span aria-hidden="true">▸</span> {folder.name}
                <span className="count">{count}</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <form className="add-folder" onSubmit={handleSubmit} noValidate>
        <label htmlFor="new-folder">새 폴더</label>
        <div className="inline-form">
          <input
            id="new-folder"
            value={name}
            maxLength={30}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
            placeholder="예) 세계관, 자료 조사"
            aria-invalid={!!error}
          />
          <button type="submit" className="btn btn-small">
            추가
          </button>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
      </form>

      <Link to="/practice" className="practice-link">
        빠른 연습장 열기
      </Link>
    </aside>
  )
}

export default Sidebar
