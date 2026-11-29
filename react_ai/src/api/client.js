import axios from 'axios'
import { clearSession, getToken } from './session.js'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

/**
 * 모든 API 에러는 이 모양으로 던집니다: { status, code, message, errors }
 * 서버 응답이 없을 때만 status 0 과 클라이언트가 정한 code(NETWORK_ERROR, TIMEOUT)를 씁니다.
 */
export class ApiError extends Error {
  constructor({ status, code = null, message, errors = {} }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
  }
}

function toApiError(error) {
  const { response } = error
  if (!response) {
    const isTimeout = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
    return new ApiError({
      status: 0,
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: isTimeout
        ? '서버 응답이 너무 오래 걸립니다. 잠시 후 다시 시도해주세요.'
        : '서버에 연결할 수 없습니다. 서버가 켜져 있는지 확인해주세요.',
    })
  }

  // 없는 경로(404), 지원하지 않는 메서드(405)는 Spring 기본 형식이라 code가 없습니다.
  const { status, data } = response
  return new ApiError({
    status,
    code: data?.code ?? null,
    message: data?.message ?? `요청을 처리하지 못했습니다. (HTTP ${status})`,
    errors: data?.errors ?? {},
  })
}

export const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ── 토큰을 붙이는 곳은 이 파일뿐입니다. 사용자는 서버가 토큰으로 알아내므로 userId는 보내지 않습니다. ──
client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 성공하면 본문만 돌려줍니다. 204(No Content)는 본문 없이 undefined.
client.interceptors.response.use(
  (response) => (response.status === 204 ? undefined : response.data),
  (error) => {
    const apiError = toApiError(error)
    // 토큰을 보냈는데 401이면 만료되었거나 잘못된 토큰입니다. 로그아웃 → 보호된 화면은 로그인 화면으로 이동합니다.
    // (로그인 실패 401 INVALID_CREDENTIALS는 토큰 없이 보낸 요청이라 해당하지 않습니다.)
    if (apiError.status === 401 && error.config?.headers?.Authorization) {
      clearSession()
      apiError.message = '로그인이 만료되었습니다. 다시 로그인해주세요.'
    }
    return Promise.reject(apiError)
  },
)

/** 정렬이 여러 개면 sort=a&sort=b 처럼 반복해서 보냅니다. */
export function pageQuery({ page = 1, size = 20, sort } = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  for (const value of [sort].flat().filter(Boolean)) params.append('sort', value)
  return params
}
