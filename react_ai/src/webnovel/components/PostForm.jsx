import { useState } from 'react'
import { validatePost } from '../utils/validation.js'
import FormField from './FormField.jsx'

// 게시글·공지 작성 폼. extra에는 출판사 이름 같은 추가 입력칸을 넣습니다.
function PostForm({ categories, initial, canPin, submitLabel, extraFields, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    category: categories[0],
    title: '',
    content: '',
    pinned: false,
    publisher: '',
    ...initial,
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')

  const change = (name) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues({ ...values, [name]: value })
    if (errors[name]) setErrors({ ...errors, [name]: '' })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const found = validatePost(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    if (!onSubmit(values)) setFormError('저장하지 못했습니다. 권한이나 브라우저 저장 공간을 확인해주세요.')
  }

  return (
    <form className="post-form" onSubmit={handleSubmit} noValidate>
      <FormField label="분류">
        {(props) => (
          <select {...props} value={values.category} onChange={change('category')}>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        )}
      </FormField>

      {extraFields?.(values, change)}

      <FormField label="제목" error={errors.title}>
        {(props) => <input {...props} value={values.title} maxLength={80} onChange={change('title')} />}
      </FormField>

      <FormField label="내용" error={errors.content} hint={`${values.content.trim().length.toLocaleString()} / 5,000자`}>
        {(props) => <textarea {...props} rows={12} value={values.content} onChange={change('content')} />}
      </FormField>

      {canPin && (
        <label className="checkbox">
          <input type="checkbox" checked={values.pinned} onChange={change('pinned')} />
          목록 맨 위에 고정
        </label>
      )}

      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      <div className="button-row">
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}

export default PostForm
