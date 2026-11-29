// localStorage를 안전하게 읽고 씁니다. (사생활 보호 모드, 저장 공간 부족 대비)

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function readText(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeText(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
