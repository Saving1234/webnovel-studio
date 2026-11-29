import { useState } from 'react'
import * as commentsApi from '../../api/comments.js'
import { useAuth } from '../auth/useAuth.js'
import { currentPathWithSearch, navigate, useQuery } from '../hooks/usePath.js'
import { useRequest } from '../hooks/useRequest.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { formatServerDateTime } from '../lib/format.js'
import { ErrorMessage, Loading } from './ApiStatus.jsx'
import Link from './Link.jsx'
import Pagination from './Pagination.jsx'

const PAGE_SIZE = 20
const MAX_LENGTH = 1000

function CommentForm({ initial = '', label, submitLabel, onSubmit, onCancel }) {
  const [content, setContent] = useState(initial)
  const { busy, error, run } = useSubmit()

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!content.trim()) return
    run(async () => {
      await onSubmit(content)
      setContent('')
    })
  }

  return (
    <form className="comment-form" onSubmit={handleSubmit}>
      <textarea
        rows={3}
        value={content}
        maxLength={MAX_LENGTH}
        onChange={(event) => setContent(event.target.value)}
        aria-label={label}
        placeholder={label}
      />
      {error?.errors.content && (
        <p className="field-error" role="alert">
          {error.errors.content}
        </p>
      )}
      <ErrorMessage error={error} shownFields={['content']} />
      <div className="button-row">
        <button type="submit" className="btn btn-small btn-primary" disabled={busy || !content.trim()}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-small" onClick={onCancel}>
            취소
          </button>
        )}
      </div>
    </form>
  )
}

function Comments({ postId }) {
  const { user } = useAuth()
  const page = Math.max(1, Math.floor(Number(useQuery('cpage'))) || 1)
  const { data, error, loading, reload } = useRequest(
    () => commentsApi.listComments(postId, { page, size: PAGE_SIZE }),
    `comments:${postId}:${page}`,
  )
  const [editingId, setEditingId] = useState(null)
  const remove = useSubmit()
  const pageUrl = (n) => `/board/${postId}?cpage=${n}`

  const add = async (content) => {
    await commentsApi.createComment(postId, content)
    // 기본 정렬이 오래된 순이라 새 댓글은 마지막 페이지에 있습니다.
    const lastPage = Math.ceil(((data?.totalElements ?? 0) + 1) / PAGE_SIZE)
    if (lastPage !== page) navigate(pageUrl(lastPage), { replace: true })
    else reload()
  }

  const removeComment = (comment) => {
    if (!window.confirm('댓글을 삭제할까요?')) return
    remove.run(async () => {
      await commentsApi.removeComment(postId, comment.id)
      if (data.content.length === 1 && page > 1) navigate(pageUrl(page - 1), { replace: true })
      else reload()
    })
  }

  return (
    <section className="comments" aria-label="댓글">
      <h2 className="sub-title">댓글 {data ? data.totalElements : ''}</h2>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      <ErrorMessage error={remove.error} />

      <ul className="comment-list">
        {data?.content.map((comment) => (
          <li key={comment.id}>
            <p className="comment-meta">
              <strong>{comment.nickname}</strong> {formatServerDateTime(comment.createdAt)}
              {comment.updatedAt !== comment.createdAt && ' (수정됨)'}
            </p>
            {editingId === comment.id ? (
              <CommentForm
                initial={comment.content}
                label="댓글 수정"
                submitLabel="저장"
                onSubmit={async (content) => {
                  await commentsApi.updateComment(postId, comment.id, content)
                  setEditingId(null)
                  reload()
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <p className="comment-body">{comment.content}</p>
                {user?.id === comment.userId && (
                  <div className="button-row">
                    <button type="button" className="text-button" onClick={() => setEditingId(comment.id)}>
                      수정
                    </button>
                    <button
                      type="button"
                      className="text-button danger"
                      onClick={() => removeComment(comment)}
                      disabled={remove.busy}
                    >
                      삭제
                    </button>
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      <Pagination page={page} totalPages={data?.totalPages ?? 0} toUrl={pageUrl} label="댓글 페이지" />

      {user ? (
        <CommentForm label="댓글 쓰기" submitLabel="등록" onSubmit={add} />
      ) : (
        <p className="muted">
          <Link to={`/login?next=${encodeURIComponent(currentPathWithSearch())}`}>로그인</Link>하면 댓글을 쓸 수 있습니다.
        </p>
      )}
    </section>
  )
}

export default Comments
