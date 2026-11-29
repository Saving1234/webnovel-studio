// API 에러 문구. 필드별 검증 메시지 중 입력칸 아래에 못 보여준 것도 함께 보여줍니다.
export function ErrorMessage({ error, onRetry, shownFields = [] }) {
  if (!error) return null
  const rest = Object.entries(error.errors ?? {}).filter(([field]) => !shownFields.includes(field))

  return (
    <div className="form-error" role="alert">
      {error.message}
      {rest.map(([field, message]) => (
        <div key={field}>
          {field}: {message}
        </div>
      ))}
      {onRetry && (
        <div>
          <button type="button" className="btn btn-small" onClick={onRetry}>
            다시 시도
          </button>
        </div>
      )}
    </div>
  )
}

export function Loading() {
  return (
    <p className="empty" role="status">
      불러오는 중…
    </p>
  )
}
