import { client, pageQuery } from './client.js'

const base = (postId) => `/api/posts/${postId}/comments`

/** @returns {Promise<import('./types.js').PageResponse<import('./types.js').CommentResponse>>} */
export const listComments = (postId, query) => client.get(base(postId), { params: pageQuery(query) })

export const createComment = (postId, content) => client.post(base(postId), { content })

export const updateComment = (postId, commentId, content) => client.patch(`${base(postId)}/${commentId}`, { content })

export const removeComment = (postId, commentId) => client.delete(`${base(postId)}/${commentId}`)
