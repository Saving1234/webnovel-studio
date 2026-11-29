import { createStore } from '../lib/createStore.js'
import { createId } from '../lib/format.js'
import { SEED_NOTICES } from '../data/seedNotices.js'

// 공지사항 저장소. 서버에 공지 API가 없어서 localStorage에 둡니다. (게시판은 api/posts.js)
export const noticeStore = createStore('wn-notices', SEED_NOTICES)

// 고정 글이 먼저, 그다음 최신순
export function sortPinnedFirst(items) {
  return [...items].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt),
  )
}

export function addNotice(user, values) {
  if (user?.role !== 'ADMIN') return null
  const notice = {
    id: createId('n'),
    category: values.category,
    publisher: values.publisher.trim() || '웹소설 저장소 운영팀',
    title: values.title.trim(),
    content: values.content.trim(),
    pinned: values.pinned,
    createdAt: new Date().toISOString(),
  }
  return noticeStore.set((list) => [notice, ...list]) ? notice : null
}

export function removeNotice(user, id) {
  if (user?.role !== 'ADMIN') return false
  return noticeStore.set((list) => list.filter((notice) => notice.id !== id))
}
