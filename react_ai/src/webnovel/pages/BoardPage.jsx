import { useState } from 'react'
import * as postsApi from '../../api/posts.js'
import { useAuth } from '../auth/useAuth.js'
import { ErrorMessage, Loading } from '../components/ApiStatus.jsx'
import Comments from '../components/Comments.jsx'
import FormField from '../components/FormField.jsx'
import Link from '../components/Link.jsx'
import Pagination from '../components/Pagination.jsx'
import RequireLogin from '../components/RequireLogin.jsx'
import { navigate, useQuery } from '../hooks/usePath.js'
import { useRequest } from '../hooks/useRequest.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { formatServerDate, formatServerDateTime } from '../lib/format.js'
import NotFoundPage from './NotFoundPage.jsx'

const PAGE_SIZE = 20
const pageUrl = (page) => (page > 1 ? `/board?page=${page}` : '/board')

function BoardList() {
  const { user } = useAuth()
  const page = Math.max(1, Math.floor(Number(useQuery('page'))) || 1)
  const { data, error, loading, reload } = useRequest(() => postsApi.listPosts({ page, size: PAGE_SIZE }), `posts:${page}`)

  return (
    <>
      <div className="section-head">
        <div>
          <p className="eyebrow">COMMUNITY</p>
          <h1 className="page-title">게시판</h1>
        </div>
        <Link to={user ? '/board/new' : `/login?next=${encodeURIComponent('/board/new')}`} className="btn btn-primary">
          글쓰기
        </Link>
      </div>
      <p className="lead">작가들이 함께 쓰는 게시판입니다. 질문, 합평 요청, 투고 후기를 나눠보세요.</p>

      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && (
        <>
          <table className="board-table">
            <thead>
              <tr>
                <th scope="col">번호</th>
                <th scope="col">제목</th>
                <th scope="col">작성자</th>
                <th scope="col">작성일</th>
                <th scope="col">조회</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((post) => (
                <tr key={post.id}>
                  <td>{post.id}</td>
                  <td className="title-cell">
                    <Link to={`/board/${post.id}`}>{post.title}</Link>
                  </td>
                  <td>{post.nickname}</td>
                  <td>{formatServerDate(post.createdAt)}</td>
                  <td>{post.viewCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.content.length === 0 && (
            <p className="empty">{data.totalElements === 0 ? '아직 글이 없습니다. 첫 글을 남겨보세요.' : '이 페이지에는 글이 없습니다.'}</p>
          )}
          <Pagination page={page} totalPages={data.totalPages} toUrl={pageUrl} />
        </>
      )}
    </>
  )
}

// 글쓰기·수정 폼. 서버 규칙: 제목 최대 200자, 내용 필수
function BoardForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const { busy, error, run } = useSubmit()

  const change = (name) => (event) => {
    setValues({ ...values, [name]: event.target.value })
    setErrors({ ...errors, [name]: '' })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const found = {}
    if (!values.title.trim()) found.title = '제목을 입력해주세요.'
    if (!values.content.trim()) found.content = '내용을 입력해주세요.'
    setErrors(found)
    if (Object.keys(found).length === 0) run(() => onSubmit({ title: values.title.trim(), content: values.content }))
  }

  return (
    <form className="post-form" onSubmit={handleSubmit} noValidate>
      <FormField label="제목" error={errors.title || error?.errors.title}>
        {(props) => <input {...props} value={values.title} maxLength={200} onChange={change('title')} />}
      </FormField>
      <FormField label="내용" error={errors.content || error?.errors.content}>
        {(props) => <textarea {...props} rows={12} value={values.content} onChange={change('content')} />}
      </FormField>
      <ErrorMessage error={error} shownFields={['title', 'content']} />
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? '저장 중…' : submitLabel}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}

function BoardDetail({ id }) {
  const { user } = useAuth()
  const { data: post, error, loading, reload } = useRequest(() => postsApi.getPost(id), `post:${id}`)
  const remove = useSubmit()

  if (loading) return <Loading />
  if (error) return error.status === 404 ? <NotFoundPage message={error.message} /> : <ErrorMessage error={error} onRetry={reload} />

  const handleRemove = () => {
    if (!window.confirm('이 글을 삭제할까요? 댓글도 함께 삭제되며 되돌릴 수 없습니다.')) return
    remove.run(async () => {
      await postsApi.removePost(post.id)
      navigate('/board', { replace: true })
    })
  }

  return (
    <article className="post-detail">
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link to="/board">게시판</Link> / <span>{post.id}번 글</span>
      </nav>
      <h1 className="page-title">{post.title}</h1>
      <p className="post-meta">
        {post.nickname} · {formatServerDateTime(post.createdAt)}
        {post.updatedAt !== post.createdAt && ' (수정됨)'} · 조회 {post.viewCount}
      </p>
      <div className="post-body">{post.content}</div>
      <ErrorMessage error={remove.error} />
      <div className="button-row">
        <Link to="/board" className="btn">
          목록
        </Link>
        {user?.id === post.userId && (
          <>
            <Link to={`/board/${post.id}/edit`} className="btn">
              수정
            </Link>
            <button type="button" className="btn danger" onClick={handleRemove} disabled={remove.busy}>
              삭제
            </button>
          </>
        )}
      </div>
      <Comments postId={post.id} />
    </article>
  )
}

function BoardWrite() {
  return (
    <>
      <h1 className="page-title">글쓰기</h1>
      <BoardForm
        initial={{ title: '', content: '' }}
        submitLabel="등록"
        onSubmit={async (values) => {
          const post = await postsApi.createPost(values)
          navigate(`/board/${post.id}`, { replace: true })
        }}
        onCancel={() => navigate('/board')}
      />
    </>
  )
}

function BoardEdit({ id }) {
  const { user } = useAuth()
  const { data: post, error, loading, reload } = useRequest(() => postsApi.getPost(id), `post-edit:${id}`)

  if (loading) return <Loading />
  if (error) return <ErrorMessage error={error} onRetry={reload} />
  if (post.userId !== user.id) {
    return (
      <section className="gate">
        <h2>수정 권한이 없습니다</h2>
        <p>글쓴이만 수정할 수 있습니다.</p>
      </section>
    )
  }

  return (
    <>
      <h1 className="page-title">글 수정</h1>
      <BoardForm
        initial={{ title: post.title, content: post.content }}
        submitLabel="수정 완료"
        onSubmit={async (values) => {
          // 부분 수정: 바뀐 필드만 보냅니다.
          const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== post[key]))
          if (Object.keys(changes).length > 0) await postsApi.updatePost(post.id, changes)
          navigate(`/board/${post.id}`, { replace: true })
        }}
        onCancel={() => navigate(`/board/${post.id}`)}
      />
    </>
  )
}

// /board, /board/new, /board/{id}, /board/{id}/edit
function BoardPage({ id, action }) {
  let content = <BoardList />
  if (id === 'new' && !action) {
    content = (
      <RequireLogin>
        <BoardWrite />
      </RequireLogin>
    )
  } else if (id && !/^\d+$/.test(id)) content = <NotFoundPage />
  else if (id && action === 'edit') {
    content = (
      <RequireLogin>
        <BoardEdit key={id} id={Number(id)} />
      </RequireLogin>
    )
  } else if (id && !action) content = <BoardDetail key={id} id={Number(id)} />
  else if (id) content = <NotFoundPage />
  return <section className="page">{content}</section>
}

export default BoardPage
