import { client, pageQuery } from './client.js'

/** @returns {Promise<import('./types.js').PageResponse<import('./types.js').PostSummaryResponse>>} */
export const listPosts = (query) => client.get('/api/posts', { params: pageQuery(query) })

/** 무한 스크롤. 첫 요청은 lastId 없이, 다음부터 직전 응답의 nextCursor를 넘깁니다. */
export const scrollPosts = ({ lastId, size = 20 } = {}) =>
  client.get('/api/posts/scroll', { params: { lastId: lastId ?? undefined, size } })

// 상세 조회는 호출할 때마다 조회수가 오릅니다.
// StrictMode에서 effect가 두 번 실행돼도 요청이 한 번만 나가도록 진행 중인 요청을 함께 씁니다.
const pendingDetails = new Map()

/** @returns {Promise<import('./types.js').PostResponse>} */
export function getPost(postId) {
  if (!pendingDetails.has(postId)) {
    const request = client.get(`/api/posts/${postId}`).finally(() => pendingDetails.delete(postId))
    pendingDetails.set(postId, request)
  }
  return pendingDetails.get(postId)
}

export const createPost = ({ title, content }) => client.post('/api/posts', { title, content })

/** 바꿀 필드만 넘깁니다. */
export const updatePost = (postId, changes) => client.patch(`/api/posts/${postId}`, changes)

export const removePost = (postId) => client.delete(`/api/posts/${postId}`)
