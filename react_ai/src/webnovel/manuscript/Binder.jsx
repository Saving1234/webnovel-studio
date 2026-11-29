import { useState } from 'react'
import { GENRE_LABELS } from '../../api/types.js'
import { ErrorMessage } from '../components/ApiStatus.jsx'
import Link from '../components/Link.jsx'
import { useSubmit } from '../hooks/useSubmit.js'

// 왼쪽 바인더: 폴더(작품)와 문서(회차). 지금 연 작품의 회차만 펼쳐 보여줍니다.
function Binder({ novels, novelId, items, docId, label, onAddFolder }) {
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('FANTASY')
  const { busy, error, run } = useSubmit()

  const submit = (event) => {
    event.preventDefault()
    if (!title.trim()) return
    run(async () => {
      await onAddFolder({ title: title.trim(), genre })
      setTitle('')
    })
  }

  return (
    <aside className="ms-binder" aria-label="바인더">
      <p className="ms-pane-title">바인더 (작품 · 회차)</p>
      <ul className="ms-tree">
        {novels.map((novel) => (
          <li key={novel.id}>
            <Link
              to={`/manuscript/${novel.id}`}
              className={`ms-item ms-folder ${novel.id === novelId && docId === undefined ? 'is-current' : ''}`}
            >
              <span aria-hidden="true">📁</span> {novel.title}
            </Link>
            {novel.id === novelId && (
              <ul>
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/manuscript/${novel.id}/${item.id}`}
                      className={`ms-item ms-doc ${item.id === docId ? 'is-current' : ''}`}
                    >
                      <span aria-hidden="true">📄</span> {label(item)}
                      {(item.isNew || item.isDirty) && (
                        <span className="ms-dirty" title={item.isNew ? '서버에 아직 없음' : '저장하지 않은 수정'}>
                          ●
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <form className="ms-add-folder" onSubmit={submit} noValidate>
        <input
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="새 작품(폴더) 제목"
          aria-label="새 작품 제목"
        />
        <select value={genre} onChange={(event) => setGenre(event.target.value)} aria-label="장르">
          {Object.entries(GENRE_LABELS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        <button type="submit" className="ms-button" disabled={busy || !title.trim()}>
          추가
        </button>
      </form>
      <ErrorMessage error={error} />
    </aside>
  )
}

export default Binder
