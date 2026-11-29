import Link from '../components/Link.jsx'

function NotFoundPage({ message = '주소가 바뀌었거나 삭제된 페이지입니다.' }) {
  return (
    <section className="gate">
      <h1 className="page-title">페이지를 찾을 수 없습니다</h1>
      <p>{message}</p>
      <Link to="/" className="btn btn-primary">
        홈으로
      </Link>
    </section>
  )
}

export default NotFoundPage
