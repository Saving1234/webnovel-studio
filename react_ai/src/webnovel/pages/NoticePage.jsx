import FormField from '../components/FormField.jsx'
import Link from '../components/Link.jsx'
import PostForm from '../components/PostForm.jsx'
import RequireLogin from '../components/RequireLogin.jsx'
import { NOTICE_CATEGORIES } from '../data/seedNotices.js'
import { TOOGOHADA_URL } from '../data/publishers.js'
import { useAuth } from '../auth/useAuth.js'
import { navigate, useQuery } from '../hooks/usePath.js'
import { formatDate } from '../lib/format.js'
import { addNotice, noticeStore, removeNotice, sortPinnedFirst } from '../stores/contentStores.js'
import NotFoundPage from './NotFoundPage.jsx'

function NoticeList() {
  const { isAdmin } = useAuth()
  const selected = useQuery('category')
  const category = NOTICE_CATEGORIES.includes(selected) ? selected : null
  const notices = sortPinnedFirst(noticeStore.useStore()).filter((item) => !category || item.category === category)

  return (
    <>
      <div className="section-head">
        <div>
          <p className="eyebrow">NOTICE</p>
          <h1 className="page-title">공지사항</h1>
        </div>
        {isAdmin && (
          <Link to="/notice/new" className="btn btn-primary">
            공지 작성
          </Link>
        )}
      </div>
      <p className="lead">
        출판사의 투고 공지·공모전·작가 이벤트를 모았습니다. 실제 출판사의 최신 투고 공지는{' '}
        <a href={TOOGOHADA_URL} target="_blank" rel="noreferrer">
          투고하다
        </a>
        에서도 확인할 수 있습니다.
      </p>

      <div className="genre-tabs" role="group" aria-label="분류">
        <Link to="/notice" className={`chip ${category ? '' : 'is-current'}`}>
          전체
        </Link>
        {NOTICE_CATEGORIES.map((item) => (
          <Link
            key={item}
            to={`/notice?category=${encodeURIComponent(item)}`}
            className={`chip ${item === category ? 'is-current' : ''}`}
          >
            {item}
          </Link>
        ))}
      </div>

      <table className="board-table">
        <thead>
          <tr>
            <th scope="col">분류</th>
            <th scope="col">제목</th>
            <th scope="col">출판사</th>
            <th scope="col">등록일</th>
          </tr>
        </thead>
        <tbody>
          {notices.map((notice) => (
            <tr key={notice.id} className={notice.pinned ? 'is-pinned' : ''}>
              <td>
                <span className="badge">{notice.pinned ? '고정' : notice.category}</span>
              </td>
              <td className="title-cell">
                <Link to={`/notice/${notice.id}`}>{notice.title}</Link>
              </td>
              <td>{notice.publisher}</td>
              <td>{formatDate(notice.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {notices.length === 0 && <p className="empty">등록된 공지가 없습니다.</p>}
    </>
  )
}

function NoticeDetail({ id }) {
  const { user, isAdmin } = useAuth()
  const notice = noticeStore.useStore().find((item) => item.id === id)
  if (!notice) return <NotFoundPage message="삭제되었거나 없는 공지입니다." />

  const handleRemove = () => {
    if (!window.confirm('이 공지를 삭제할까요? 되돌릴 수 없습니다.')) return
    if (removeNotice(user, notice.id)) navigate('/notice')
  }

  return (
    <article className="post-detail">
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link to="/notice">공지사항</Link> / <span>{notice.category}</span>
      </nav>
      <h1 className="page-title">{notice.title}</h1>
      <p className="post-meta">
        <span className="badge">{notice.category}</span> {notice.publisher} · {formatDate(notice.createdAt)}
      </p>
      <div className="post-body">{notice.content}</div>
      <div className="button-row">
        <Link to="/notice" className="btn">
          목록
        </Link>
        {isAdmin && (
          <button type="button" className="btn danger" onClick={handleRemove}>
            삭제
          </button>
        )}
      </div>
    </article>
  )
}

function NoticeWrite() {
  const { user } = useAuth()
  return (
    <RequireLogin admin>
      <h1 className="page-title">공지 작성</h1>
      <PostForm
        categories={NOTICE_CATEGORIES}
        canPin
        submitLabel="공지 등록"
        extraFields={(values, change) => (
          <FormField label="출판사 / 작성 주체" hint="비워두면 ‘웹소설 저장소 운영팀’으로 등록됩니다.">
            {(props) => <input {...props} value={values.publisher} maxLength={30} onChange={change('publisher')} />}
          </FormField>
        )}
        onSubmit={(values) => {
          const notice = addNotice(user, values)
          if (notice) navigate(`/notice/${notice.id}`, { replace: true })
          return !!notice
        }}
        onCancel={() => navigate('/notice')}
      />
    </RequireLogin>
  )
}

// /notice, /notice/new, /notice/{id}
function NoticePage({ id }) {
  let content = <NoticeList />
  if (id === 'new') content = <NoticeWrite />
  else if (id) content = <NoticeDetail id={id} />
  return <section className="page">{content}</section>
}

export default NoticePage
