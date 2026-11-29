import { navigate, usePath } from '../hooks/usePath.js'

// <a> 태그처럼 쓰되 페이지를 새로 불러오지 않고 주소만 바꿉니다.
// Ctrl/Cmd 클릭, 가운데 클릭은 브라우저 기본 동작(새 탭)을 그대로 둡니다.
function Link({ to, activeMatch, className = '', children, ...rest }) {
  const path = usePath()
  const isActive = activeMatch !== undefined && (path === activeMatch || path.startsWith(`${activeMatch}/`))

  const handleClick = (event) => {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(to)
  }

  return (
    <a
      href={to}
      className={className}
      aria-current={isActive ? 'page' : undefined}
      onClick={handleClick}
      {...rest}
    >
      {children}
    </a>
  )
}

export default Link
