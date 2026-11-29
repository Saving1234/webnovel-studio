import { useState } from 'react'
import { countChars, formatDateTime } from '../lib/format.js'

// 집필 창: 파일 이름과 본문을 고치면 바로 저장합니다.
function NovelWindow({ file, folderName, template, onChange, onRemove }) {
  const [saveFailed, setSaveFailed] = useState(false)
  const { withSpaces, withoutSpaces } = countChars(file.content)

  const save = (changes) => setSaveFailed(!onChange(changes))

  const download = () => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${file.name}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <article className="editor">
      <div className="editor-head">
        <input
          className="editor-title"
          value={file.name}
          maxLength={40}
          onChange={(event) => save({ name: event.target.value })}
          onBlur={(event) => {
            if (!event.target.value.trim()) save({ name: '제목 없음' })
          }}
          aria-label="파일 이름"
        />
        <div className="button-row">
          {template && (
            <button
              type="button"
              className="btn btn-small"
              onClick={() => save({ content: `${file.content}${file.content ? '\n\n' : ''}${template}` })}
            >
              {folderName} 양식 넣기
            </button>
          )}
          <button type="button" className="btn btn-small" onClick={download}>
            .txt 내려받기
          </button>
          <button type="button" className="btn btn-small danger" onClick={onRemove}>
            삭제
          </button>
        </div>
      </div>

      <textarea
        className="editor-body"
        value={file.content}
        onChange={(event) => save({ content: event.target.value })}
        placeholder="여기에 설정이나 원고를 적어보세요."
        aria-label={`${file.name} 본문`}
      />

      <p className="editor-status">
        공백 포함 {withSpaces.toLocaleString()}자 · 공백 제외 {withoutSpaces.toLocaleString()}자 ·{' '}
        {saveFailed ? (
          <span role="alert" className="field-error">
            저장 실패 — 글을 따로 복사해 두세요.
          </span>
        ) : (
          <>자동 저장됨 {formatDateTime(file.updatedAt)}</>
        )}
      </p>
    </article>
  )
}

export default NovelWindow
