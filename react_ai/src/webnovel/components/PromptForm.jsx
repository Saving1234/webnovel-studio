import { useState } from 'react'

// 홈의 장르 검색창: "로판", "회귀 무협"처럼 입력하면 맞는 장르 리포트로 이동합니다.
function PromptForm({ onSubmit }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const prompt = text.trim()
    if (!prompt) {
      setError('장르나 키워드를 입력해주세요.')
      return
    }
    setError(onSubmit(prompt) ?? '')
  }

  return (
    <form className="prompt-form" onSubmit={handleSubmit} noValidate>
      <div className="prompt-row">
        <input
          type="search"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setError('')
          }}
          placeholder="예) 로판, 회귀 무협, 현판 딸깍물"
          aria-label="장르 키워드"
          aria-invalid={!!error}
          aria-describedby={error ? 'prompt-error' : undefined}
        />
        <button type="submit" className="btn btn-primary">
          리포트 보기
        </button>
      </div>
      {error && (
        <p id="prompt-error" className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

export default PromptForm
