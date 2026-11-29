import { createStore } from '../lib/createStore.js'

// 화면 모드('light' | 'dark'). 브라우저에 저장해 다시 열어도 유지합니다.
const themeStore = createStore('wn-theme', 'light')

function applyTheme() {
  const isDark = themeStore.get() === 'dark'
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#2a2a2d' : '#ffffff')
}

applyTheme()
themeStore.subscribe(applyTheme)
// 다른 탭에서 바꾼 경우: 저장소가 값을 갱신한 뒤에 적용합니다.
window.addEventListener('storage', applyTheme)

export const useTheme = () => themeStore.useStore()

export const toggleTheme = () => themeStore.set((theme) => (theme === 'dark' ? 'light' : 'dark'))
