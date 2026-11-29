import { useState } from 'react'

const STORAGE_KEY = 'webnovel-saved-phrases'

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(data) ? data.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

// 저장한 문구 목록을 localStorage와 함께 관리합니다.
export function useSavedPhrases() {
  const [phrases, setPhrases] = useState(load)

  const update = (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setPhrases(next)
    } catch {
      window.alert('문구를 저장할 수 없습니다. 브라우저 저장 공간을 확인해주세요.')
    }
  }

  const savePhrase = (text) => {
    // 이미 있는 문구는 다시 저장하지 않습니다.
    if (!phrases.includes(text)) update([text, ...phrases])
  }

  const removePhrase = (text) => update(phrases.filter((item) => item !== text))

  return { phrases, savePhrase, removePhrase }
}
