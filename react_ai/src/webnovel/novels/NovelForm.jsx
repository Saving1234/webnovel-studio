import { useState } from 'react'
import { GENRE_LABELS, NOVEL_STATUS_LABELS } from '../../api/types.js'
import { ErrorMessage } from '../components/ApiStatus.jsx'
import FormField from '../components/FormField.jsx'
import { useSubmit } from '../hooks/useSubmit.js'

const options = (labels) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ))

// 작품 등록·수정 폼
function NovelForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(
    initial ?? { title: '', genre: 'FANTASY', status: 'ONGOING', synopsis: '' },
  )
  const [titleError, setTitleError] = useState('')
  const { busy, error, run } = useSubmit()

  const change = (name) => (event) => {
    setValues({ ...values, [name]: event.target.value })
    if (name === 'title') setTitleError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!values.title.trim()) return setTitleError('제목을 입력해주세요.')
    run(() => onSubmit({ ...values, title: values.title.trim() }))
  }

  return (
    <form className="post-form" onSubmit={handleSubmit} noValidate>
      <FormField label="제목" error={titleError || error?.errors.title}>
        {(props) => <input {...props} value={values.title} maxLength={200} onChange={change('title')} />}
      </FormField>
      <FormField label="장르" error={error?.errors.genre}>
        {(props) => (
          <select {...props} value={values.genre} onChange={change('genre')}>
            {options(GENRE_LABELS)}
          </select>
        )}
      </FormField>
      <FormField label="연재 상태" error={error?.errors.status}>
        {(props) => (
          <select {...props} value={values.status} onChange={change('status')}>
            {options(NOVEL_STATUS_LABELS)}
          </select>
        )}
      </FormField>
      <FormField label="시놉시스 (선택)" error={error?.errors.synopsis}>
        {(props) => <textarea {...props} rows={6} value={values.synopsis} onChange={change('synopsis')} />}
      </FormField>
      <ErrorMessage error={error} shownFields={['title', 'genre', 'status', 'synopsis']} />
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? '저장 중…' : submitLabel}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}

export default NovelForm
