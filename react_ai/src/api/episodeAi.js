import { client } from './client.js'

// LLM 호출은 수십 초~수 분이 걸리므로 타임아웃을 넉넉히 둡니다.
const AI_TIMEOUT_MS = 6 * 60 * 1000

const base = (novelId, episodeId) => `/api/novels/${novelId}/episodes/${episodeId}/ai`

/**
 * AI 교정 제안 (비용 발생). apply가 false면 원고를 저장하지 않습니다.
 * @returns {Promise<import('./types.js').EpisodeAiResponse>}
 */
export const revise = (novelId, episodeId, { instruction, apply = false } = {}) =>
  client.post(`${base(novelId, episodeId)}/revise`, { instruction: instruction || undefined, apply }, {
    timeout: AI_TIMEOUT_MS,
  })

/**
 * 수락한 항목만 원고에 저장합니다. (LLM 호출 없음)
 * @param {{ original: string, revised: string }[]} edits 1~200개
 * @returns {Promise<import('./types.js').EpisodeAiResponse>}
 */
export const applyEdits = (novelId, episodeId, edits) =>
  client.post(`${base(novelId, episodeId)}/apply-edits`, {
    edits: edits.map(({ original, revised }) => ({ original, revised })),
  })
