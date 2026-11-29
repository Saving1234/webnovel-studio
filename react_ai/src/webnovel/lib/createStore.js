import { useSyncExternalStore } from 'react'
import { readJSON, writeJSON } from './storage.js'

// localStorage 한 칸을 여러 컴포넌트가 함께 쓰는 작은 저장소입니다.
// 서버를 붙이면 set 안에서 API를 호출하고, 응답으로 state를 바꾸면 됩니다.
export function createStore(key, seed) {
  let state = readJSON(key, null)
  if (state === null) {
    state = typeof seed === 'function' ? seed() : seed
    writeJSON(key, state)
  }

  const listeners = new Set()
  const emit = () => listeners.forEach((listener) => listener())

  // 다른 탭에서 바뀐 내용도 반영합니다. (예: 다른 탭에서 로그아웃)
  window.addEventListener('storage', (event) => {
    if (event.key !== key) return
    state = readJSON(key, state)
    emit()
  })

  const get = () => state

  // 저장에 실패하면 false를 돌려주고, 화면 상태는 바꾸지 않습니다.
  const set = (updater) => {
    const next = typeof updater === 'function' ? updater(state) : updater
    if (!writeJSON(key, next)) return false
    state = next
    emit()
    return true
  }

  const subscribe = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  const useStore = () => useSyncExternalStore(subscribe, get)

  return { get, set, subscribe, useStore }
}
