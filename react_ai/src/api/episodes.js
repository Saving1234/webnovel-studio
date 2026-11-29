import { client } from './client.js'

const base = (novelId) => `/api/novels/${novelId}/episodes`

/** 본문은 빠져 있습니다. @returns {Promise<import('./types.js').EpisodeSummaryResponse[]>} */
export const list = (novelId) => client.get(base(novelId))

/** @returns {Promise<import('./types.js').EpisodeResponse>} */
export const get = (novelId, episodeId) => client.get(`${base(novelId)}/${episodeId}`)

export const create = (novelId, { episodeNo, title, content }) => client.post(base(novelId), { episodeNo, title, content })

export const update = (novelId, episodeId, body) => client.patch(`${base(novelId)}/${episodeId}`, body)

export const remove = (novelId, episodeId) => client.delete(`${base(novelId)}/${episodeId}`)
