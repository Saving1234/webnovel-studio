import { client } from './client.js'

/** 회원가입. 응답에 토큰이 없으므로 가입 후 login을 따로 호출합니다. @returns {Promise<import('./types.js').UserResponse>} */
export const signup = ({ email, password, nickname }) => client.post('/api/users', { email, password, nickname })

/** @returns {Promise<import('./types.js').LoginResponse>} */
export const login = ({ email, password }) => client.post('/api/users/login', { email, password })

// 아래는 토큰으로 본인을 알아내는 /api/users/me 를 씁니다.

/** @returns {Promise<import('./types.js').UserResponse>} */
export const getMe = () => client.get('/api/users/me')

/** @param {import('./types.js').UserUpdateRequest} changes */
export const updateMe = (changes) => client.patch('/api/users/me', changes)

/** 회원 탈퇴: 게시글·댓글·작품·회차가 모두 삭제됩니다. */
export const removeMe = () => client.delete('/api/users/me')
