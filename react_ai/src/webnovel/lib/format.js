export function createId(prefix) {
  const random = crypto.getRandomValues(new Uint32Array(2))
  return `${prefix}-${[...random].map((n) => n.toString(36)).join('')}`
}

export function formatDate(value) {
  const date = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`
}

export function formatDateTime(value) {
  const date = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${formatDate(value)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// 줄바꿈은 글자 수에서 뺍니다.
export function countChars(text) {
  return {
    withSpaces: [...text.replace(/[\r\n]/g, '')].length,
    withoutSpaces: [...text.replace(/\s/g, '')].length,
  }
}

// 서버의 createdAt/updatedAt은 시간대 없는 KST 문자열("2026-11-28T16:59:33.419828")입니다.
// Date로 바꾸면 시간대 해석이 끼어들 수 있어 글자를 그대로 잘라 씁니다.
export const formatServerDate = (value) => value.slice(0, 10).replaceAll('-', '.')
export const formatServerDateTime = (value) => `${formatServerDate(value)} ${value.slice(11, 16)}`
