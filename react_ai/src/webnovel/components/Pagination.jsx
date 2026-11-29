import Link from './Link.jsx'

// page는 1부터. 현재 페이지 주변 5개만 보여줍니다.
function Pagination({ page, totalPages, toUrl, label = '페이지' }) {
  if (totalPages <= 1) return null
  const count = Math.min(5, totalPages)
  const start = Math.max(1, Math.min(page - 2, totalPages - count + 1))
  const numbers = Array.from({ length: count }, (_, i) => start + i)
  const item = (to, text, current) => (
    <Link key={text} to={toUrl(to)} className={`chip ${current ? 'is-current' : ''}`}>
      {text}
    </Link>
  )

  return (
    <nav className="pagination" aria-label={label}>
      {page > 1 && item(page - 1, '이전')}
      {numbers.map((n) => item(n, String(n), n === page))}
      {page < totalPages && item(page + 1, '다음')}
    </nav>
  )
}

export default Pagination
