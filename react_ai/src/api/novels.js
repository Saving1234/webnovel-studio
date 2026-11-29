import { client } from './client.js'

/** 내 작품 목록 (토큰의 사용자 기준). @returns {Promise<import('./types.js').NovelResponse[]>} */
export const list = () => client.get('/api/novels')

/** 남의 작품이면 서버가 403을 줍니다. @returns {Promise<import('./types.js').NovelResponse>} */
export const get = (novelId) => client.get(`/api/novels/${novelId}`)

export const create = ({ title, genre, synopsis, status }) => client.post('/api/novels', { title, genre, synopsis, status })

export const update = (novelId, body) => client.patch(`/api/novels/${novelId}`, body)

export const remove = (novelId) => client.delete(`/api/novels/${novelId}`)
