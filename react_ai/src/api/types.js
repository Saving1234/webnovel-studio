// 서버 명세의 타입(JSDoc)과 Enum. 서버에 없는 필드는 추가하지 않습니다.

/** @typedef {'USER'|'ADMIN'} Role */
/** @typedef {'FANTASY'|'MODERN_FANTASY'|'ROMANCE'|'ROMANCE_FANTASY'|'MARTIAL_ARTS'|'SF'|'MYSTERY'|'HORROR'|'LIGHT_NOVEL'|'ETC'} Genre */
/** @typedef {'ONGOING'|'COMPLETED'|'HIATUS'} NovelStatus */
/** @typedef {'RULE'|'AI_STYLE'|'FLOW'|'EXPRESSION'|'SPELLING'} EditType */
/** @typedef {'APPLIED'|'NOT_FOUND'|'AMBIGUOUS'|'UNCHANGED'} EditStatus */

// ── Request (사용자는 Authorization 헤더의 토큰으로 구분하므로 userId는 보내지 않습니다) ──
/** @typedef {{ email: string, password: string, nickname: string }} UserCreateRequest */
/** @typedef {{ email: string, password: string }} LoginRequest */
/** @typedef {{ nickname?: string, password?: string }} UserUpdateRequest */
/** @typedef {{ title: string, content: string }} PostCreateRequest */
/** @typedef {{ title?: string, content?: string }} PostUpdateRequest */
/** @typedef {{ content: string }} CommentRequest */
/** @typedef {{ title: string, genre: Genre, synopsis?: string, status?: NovelStatus }} NovelCreateRequest */
/** @typedef {Partial<NovelCreateRequest>} NovelUpdateRequest */
/** @typedef {{ episodeNo: number, title: string, content: string }} EpisodeCreateRequest */
/** @typedef {Partial<EpisodeCreateRequest>} EpisodeUpdateRequest */
/** @typedef {{ instruction?: string, apply?: boolean }} EpisodeAiRequest */
/** @typedef {{ edits: { original: string, revised: string }[] }} ApplyEditsRequest */

// ── Response ── (createdAt/updatedAt: 시간대 없는 KST 문자열)
/** @typedef {{ id: number, email: string, nickname: string, role: Role, createdAt: string, updatedAt: string }} UserResponse */
/** @typedef {{ accessToken: string, tokenType: 'Bearer', expiresIn: number, user: UserResponse }} LoginResponse expiresIn은 초 단위 */
/** @typedef {{ id: number, nickname: string, title: string, viewCount: number, createdAt: string }} PostSummaryResponse */
/** @typedef {{ id: number, userId: number, nickname: string, title: string, content: string, viewCount: number, createdAt: string, updatedAt: string }} PostResponse */
/** @typedef {{ id: number, postId: number, userId: number, nickname: string, content: string, createdAt: string, updatedAt: string }} CommentResponse */
/** @typedef {{ id: number, userId: number, nickname: string, title: string, genre: Genre, synopsis: string|null, status: NovelStatus, createdAt: string, updatedAt: string }} NovelResponse */
/** @typedef {{ id: number, episodeNo: number, title: string, createdAt: string, updatedAt: string }} EpisodeSummaryResponse */
/** @typedef {{ id: number, novelId: number, episodeNo: number, title: string, content: string, charCount: number, createdAt: string, updatedAt: string }} EpisodeResponse */
/** @typedef {{ type: EditType|null, original: string, revised: string, reason: string|null, status: EditStatus }} AiEdit */
/**
 * @typedef {{ novelId: number, episodeId: number, episodeNo: number, applied: boolean, summary: string|null,
 *   appliedCount: number, skippedCount: number, edits: AiEdit[], originalContent: string, revisedContent: string }} EpisodeAiResponse
 */
/**
 * @template T
 * @typedef {{ content: T[], size: number, number: number, totalElements: number, totalPages: number }} PageResponse
 */
/**
 * @template T
 * @typedef {{ content: T[], size: number, hasNext: boolean, nextCursor: number|null }} CursorResponse
 */

export const GENRE_LABELS = {
  FANTASY: '판타지',
  MODERN_FANTASY: '현대 판타지',
  ROMANCE: '로맨스',
  ROMANCE_FANTASY: '로맨스 판타지',
  MARTIAL_ARTS: '무협',
  SF: 'SF',
  MYSTERY: '미스터리/추리',
  HORROR: '공포',
  LIGHT_NOVEL: '라이트노벨',
  ETC: '기타',
}
export const NOVEL_STATUS_LABELS = { ONGOING: '연재 중', COMPLETED: '완결', HIATUS: '휴재' }
export const EDIT_TYPE_LABELS = {
  RULE: '집필 규칙 위반',
  AI_STYLE: 'AI 같은 문체',
  FLOW: '어색한 연결',
  EXPRESSION: '부자연스러운 표현',
  SPELLING: '맞춤법',
}
export const EDIT_STATUS_LABELS = {
  APPLIED: '반영 가능',
  NOT_FOUND: '원고에서 위치를 찾지 못했습니다.',
  AMBIGUOUS: '같은 문장이 여러 번 있어 건너뜁니다.',
  UNCHANGED: '바뀌는 내용이 없습니다.',
}
