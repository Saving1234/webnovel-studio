import { useSyncExternalStore } from 'react'

// 외부 라이브러리 없이 History API로 주소를 다룹니다.
// 화면(폴더, 파일, 게시글)마다 주소가 달라서 새로고침이나 링크 공유를 해도 같은 화면이 열립니다.
function subscribe(onChange) {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

const currentUrl = () => window.location.pathname + window.location.search

// 저장하지 않은 글이 있는 화면이 등록합니다. false를 돌려주면 이동하지 않습니다.
let leaveGuard = null
let lastUrl = currentUrl()

// 브라우저의 뒤로/앞으로 가기. 화면이 바뀌기 전에 확인해야 하므로 가장 먼저 등록합니다.
window.addEventListener('popstate', (event) => {
  if (event.isTrusted && currentUrl() !== lastUrl && leaveGuard && !leaveGuard()) {
    window.history.pushState(null, '', lastUrl) // 원래 화면 주소로 되돌립니다.
    event.stopImmediatePropagation()
    return
  }
  lastUrl = currentUrl()
})
export function setLeaveGuard(guard) {
  leaveGuard = guard
}

export function navigate(path, { replace = false } = {}) {
  if (currentUrl() === path) return true
  if (leaveGuard && !leaveGuard()) return false
  if (replace) window.history.replaceState(null, '', path)
  else window.history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
  if (!replace) window.scrollTo(0, 0)
  return true
}

export function usePath() {
  return useSyncExternalStore(subscribe, () => window.location.pathname)
}

// 주소의 ?뒤 값을 읽습니다. 예: /login?next=/studio
export function useQuery(name) {
  const search = useSyncExternalStore(subscribe, () => window.location.search)
  return new URLSearchParams(search).get(name)
}

// 로그인 뒤 돌아갈 주소는 우리 사이트 안의 경로만 허용합니다.
export function safeNext(next) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export function currentPathWithSearch() {
  return currentUrl()
}
