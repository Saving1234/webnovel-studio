import { useRef, useState } from 'react'

// 저장·삭제처럼 한 번만 보내야 하는 요청. 진행 중에는 다시 실행하지 않습니다.
export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const runningRef = useRef(false)

  const run = async (task) => {
    if (runningRef.current) return false
    runningRef.current = true
    setBusy(true)
    setError(null)
    try {
      await task()
      return true
    } catch (caught) {
      caught.errors ??= {}
      setError(caught)
      return false
    } finally {
      runningRef.current = false
      setBusy(false)
    }
  }

  return { busy, error, run, clearError: () => setError(null) }
}
