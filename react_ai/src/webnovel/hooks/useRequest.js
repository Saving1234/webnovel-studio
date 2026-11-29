import { useEffect, useRef, useState } from 'react'

// 조회 API를 호출합니다. key가 바뀌면 다시 불러오고, 늦게 도착한 이전 응답은 버립니다.
export function useRequest(load, key) {
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [version, setVersion] = useState(0)
  const loadRef = useRef(load)

  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let alive = true
    loadRef.current().then(
      (data) => alive && setState({ key, data, error: null }),
      (error) => alive && setState({ key, data: null, error }),
    )
    return () => {
      alive = false
    }
  }, [key, version])

  const isFresh = state.key === key
  return {
    data: isFresh ? state.data : null,
    error: isFresh ? state.error : null,
    loading: !isFresh,
    reload: () => setVersion((value) => value + 1),
    setData: (data) => setState({ key, data, error: null }),
  }
}
