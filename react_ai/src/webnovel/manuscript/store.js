import { createStore } from '../lib/createStore.js'
import { createId } from '../lib/format.js'

// 원고 저장소: 폴더 = 서버의 작품, 문서 = 서버의 회차(/api/novels/{novelId}/episodes)
// 서버에 없는 것만 이 브라우저에 계정별로 둡니다.
//   서식(style)·시놉시스·메모, 저장 버튼을 누르기 전의 수정(draft), 아직 등록하지 않은 새 문서
// (예전 브라우저 전용 원고는 'wn-manuscript:{userId}' 칸에 지우지 않고 그대로 남아 있습니다.)

export const FONTS = [
  { key: 'myeongjo', label: '나눔명조', family: "'Nanum Myeongjo', Batang, serif" },
  { key: 'gothic', label: '본고딕', family: "'Noto Sans KR', 'Malgun Gothic', sans-serif" },
  { key: 'batang', label: '바탕', family: 'Batang, AppleMyungjo, serif' },
  { key: 'malgun', label: '맑은 고딕', family: "'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif" },
  { key: 'mono', label: '고정폭', family: "Consolas, 'D2Coding', monospace" },
]
export const SIZES = [12, 14, 16, 18, 20, 24, 28, 32]
// 색은 이름으로 저장합니다. 실제 색은 밝은 모드/다크 모드에 맞춰 CSS가 정합니다.
export const COLORS = [
  { key: 'default', label: '기본', value: 'var(--ink)' },
  { key: 'red', label: '빨강', value: 'var(--pen-red)' },
  { key: 'yellow', label: '노랑', value: 'var(--pen-yellow)' },
  { key: 'blue', label: '파랑', value: 'var(--pen-blue)' },
  { key: 'green', label: '초록', value: 'var(--pen-green)' },
]
export const DEFAULT_STYLE = { font: 'myeongjo', size: 16, color: 'default' }

// 저장된 값이 목록에 없으면 기본값을 씁니다.
export function readStyle(style) {
  return {
    font: FONTS.some((item) => item.key === style?.font) ? style.font : DEFAULT_STYLE.font,
    size: SIZES.includes(style?.size) ? style.size : DEFAULT_STYLE.size,
    color: COLORS.some((item) => item.key === style?.color) ? style.color : DEFAULT_STYLE.color,
  }
}

const stores = new Map()

export function getLocalStore(userId) {
  if (!stores.has(userId)) stores.set(userId, createStore(`wn-ms-local:${userId}`, { docs: {}, newDocs: [] }))
  return stores.get(userId)
}

export const episodeKey = (episodeId) => `e${episodeId}`
export const isNewId = (id) => typeof id === 'string' && id.startsWith('n-')

export function createLocalActions(store) {
  const patchDoc = (key, change) =>
    store.set((data) => ({ ...data, docs: { ...data.docs, [key]: change(data.docs[key] ?? {}) } }))
  const withoutKey = (docs, key) => Object.fromEntries(Object.entries(docs).filter(([k]) => k !== key))

  return {
    setMeta: (key, changes) => patchDoc(key, (doc) => ({ ...doc, ...changes })),
    editDraft: (key, changes) => patchDoc(key, (doc) => ({ ...doc, draft: { ...doc.draft, ...changes } })),
    clearDraft: (key) => patchDoc(key, (doc) => ({ ...doc, draft: null })),
    addNew(novelId, episodeNo, style = DEFAULT_STYLE) {
      const doc = { id: createId('n'), novelId, episodeNo: String(episodeNo), title: '', content: '' }
      const ok = store.set((data) => ({ docs: { ...data.docs, [doc.id]: { style } }, newDocs: [...data.newDocs, doc] }))
      return ok ? doc : null
    },
    editNew: (id, changes) =>
      store.set((data) => ({ ...data, newDocs: data.newDocs.map((doc) => (doc.id === id ? { ...doc, ...changes } : doc)) })),
    // 서버 등록에 성공하면 새 문서의 서식·메모를 서버 회차 칸으로 옮깁니다.
    promote: (id, episodeId) =>
      store.set((data) => ({
        docs: { ...withoutKey(data.docs, id), [episodeKey(episodeId)]: { ...data.docs[id], draft: null } },
        newDocs: data.newDocs.filter((doc) => doc.id !== id),
      })),
    removeNew: (id) =>
      store.set((data) => ({ docs: withoutKey(data.docs, id), newDocs: data.newDocs.filter((doc) => doc.id !== id) })),
    removeKey: (key) => store.set((data) => ({ ...data, docs: withoutKey(data.docs, key) })),
  }
}
