import { useCallback, useSyncExternalStore } from 'react'

// 화면 크기가 조건(query)에 맞는지 알려주는 훅 (window.matchMedia)
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query],
  )

  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
