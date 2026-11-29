import { useState } from 'react'

const STORAGE_KEY = 'webnovel-practice-text'
const FONTS = [
  { label: '고딕', value: "'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif" },
  { label: '명조', value: "Batang, AppleMyungjo, serif" },
]
const SIZES = [10, 15, 20, 25, 30, 35, 40, 45, 50]
const COLORS = [
  { label: '기본', value: 'var(--ink)' },
  { label: '빨강', value: 'var(--pen-red)' },
  { label: '노랑', value: 'var(--pen-yellow)' },
  { label: '파랑', value: 'var(--pen-blue)' },
]
// 예전에 색 코드로 저장한 선택도 이어서 쓸 수 있게 바꿔 줍니다.
const OLD_COLORS = {
  '#d32f2f': 'var(--pen-red)',
  '#ff7b72': 'var(--pen-red)',
  '#d4a000': 'var(--pen-yellow)',
  '#e8c24a': 'var(--pen-yellow)',
  '#1d4ed8': 'var(--pen-blue)',
  '#7fb0ff': 'var(--pen-blue)',
}

function loadText() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

const STYLE_KEY = 'webnovel-practice-style'

// 저장된 설정이 없거나 목록에 없는 값이면 기본값을 씁니다.
function loadStyle() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(STYLE_KEY))
  } catch {
    saved = null
  }

  const savedColor = OLD_COLORS[saved?.color] ?? saved?.color

  return {
    font: FONTS.some((item) => item.value === saved?.font) ? saved.font : FONTS[0].value,
    size: SIZES.includes(saved?.size) ? saved.size : 15,
    color: COLORS.some((item) => item.value === savedColor) ? savedColor : COLORS[0].value,
  }
}

function OptionList({ title, options, selected, onSelect }) {
  return (
    <div className="option-list">
      <strong>{title}</strong>
      <ul>
        {options.map((option) => (
          <li key={option.label}>
            <button
              type="button"
              className="sub-button"
              aria-pressed={option.value === selected}
              onClick={() => onSelect(option.value)}
            >
              {option.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PracticePage() {
  const [text, setText] = useState(loadText)
  const [saveFailed, setSaveFailed] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [style, setStyle] = useState(loadStyle)
  const { font, size, color } = style

  // 글꼴, 크기, 색을 고를 때마다 localStorage에 저장합니다.
  const changeStyle = (name, value) => {
    const next = { ...style, [name]: value }
    setStyle(next)
    try {
      localStorage.setItem(STYLE_KEY, JSON.stringify(next))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }

  // 글자를 입력할 때마다 localStorage에 자동 저장합니다.
  const handleChange = (event) => {
    const value = event.target.value
    setText(value)
    try {
      localStorage.setItem(STORAGE_KEY, value)
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }

  // 줄바꿈은 글자 수에서 제외합니다.
  const withSpaces = [...text.replace(/[\r\n]/g, '')].length
  const withoutSpaces = [...text.replace(/\s/g, '')].length

  return (
    <section className="practice">
      <h1 className="page-title">연습장</h1>

      <button
        type="button"
        className="main-button"
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((open) => !open)}
      >
        글꼴 선택
      </button>

      {isMenuOpen && (
        <div className="font-menu">
          <OptionList
            title="글꼴 종류"
            options={FONTS}
            selected={font}
            onSelect={(value) => changeStyle('font', value)}
          />
          <OptionList
            title="글자 크기"
            options={SIZES.map((value) => ({ label: String(value), value }))}
            selected={size}
            onSelect={(value) => changeStyle('size', value)}
          />
          <OptionList
            title="글자 색"
            options={COLORS}
            selected={color}
            onSelect={(value) => changeStyle('color', value)}
          />
        </div>
      )}

      <textarea
        value={text}
        onChange={handleChange}
        placeholder="작성해주세요"
        aria-label="연습장"
        style={{ fontFamily: font, fontSize: `${size}px`, color }}
      />

      <p className="count">
        공백 포함 {withSpaces}자 · 공백 제외 {withoutSpaces}자
      </p>
      {saveFailed && <p role="alert">자동 저장에 실패했습니다. 글을 따로 복사해 두세요.</p>}
    </section>
  )
}

export default PracticePage
