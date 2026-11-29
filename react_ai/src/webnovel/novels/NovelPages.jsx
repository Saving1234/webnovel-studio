import { useState } from 'react'
import * as episodesApi from '../../api/episodes.js'
import * as novelsApi from '../../api/novels.js'
import { GENRE_LABELS, NOVEL_STATUS_LABELS } from '../../api/types.js'
import { useAuth } from '../auth/useAuth.js'
import { ErrorMessage, Loading } from '../components/ApiStatus.jsx'
import Link from '../components/Link.jsx'
import Modal from '../components/Modal.jsx'
import RequireLogin from '../components/RequireLogin.jsx'
import { navigate, useQuery } from '../hooks/usePath.js'
import { useRequest } from '../hooks/useRequest.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { formatServerDate, formatServerDateTime } from '../lib/format.js'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import DeniedRedirect from './DeniedRedirect.jsx'
import EpisodePage from './EpisodePage.jsx'
import NovelForm from './NovelForm.jsx'
import { getMyNovel, isDenied } from './ownNovel.js'

function MyNovels({ isCreating }) {
  const wasDenied = useQuery('denied') === '1'
  const { user } = useAuth()
  const { data, error, loading, reload } = useRequest(novelsApi.list, `novels:${user.id}`)

  return (
    <>
      <div className="section-head">
        <div>
          <p className="eyebrow">MY NOVELS</p>
          <h1 className="page-title">내 작품</h1>
        </div>
        <Link to="/novels/new" className="btn btn-primary">
          작품 만들기
        </Link>
      </div>
      {wasDenied && (
        <p className="form-error" role="alert">
          접근할 수 없는 작품입니다.
        </p>
      )}
      <p className="lead">서버에 저장되는 내 작품과 회차 원고입니다.</p>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data?.length === 0 && <p className="empty">등록한 작품이 없습니다.</p>}
      <ul className="folder-grid">
        {data?.map((novel) => (
          <li key={novel.id}>
            <Link to={`/novels/${novel.id}`} className="folder-card">
              <strong>{novel.title}</strong>
              <span>
                {GENRE_LABELS[novel.genre]} · {NOVEL_STATUS_LABELS[novel.status]}
              </span>
              {novel.synopsis && <span className="clamp">{novel.synopsis}</span>}
              <small>{formatServerDate(novel.createdAt)} 등록</small>
            </Link>
          </li>
        ))}
      </ul>
      {isCreating && <NovelCreateModal />}
    </>
  )
}

// 작품 만들기 모달. /novels/new 주소로 열립니다.
function NovelCreateModal() {
  const close = () => navigate('/novels', { replace: true })

  return (
    <Modal title="작품 만들기" showClose={false} onClose={close}>
      <NovelForm
        submitLabel="등록"
        onSubmit={async (values) => {
          const novel = await novelsApi.create(values)
          navigate(`/novels/${novel.id}`, { replace: true })
        }}
        onCancel={close}
      />
    </Modal>
  )
}

function NovelDetail({ novelId }) {
  const { user } = useAuth()
  const novel = useRequest(() => getMyNovel(novelId, user.id), `novel:${novelId}:${user.id}`)
  const episodes = useRequest(() => episodesApi.list(novelId), `episodes:${novelId}`)
  const [isEditing, setIsEditing] = useState(false)
  const remove = useSubmit()

  if (novel.loading) return <Loading />
  if (novel.error) {
    return isDenied(novel.error) ? (
      <DeniedRedirect error={novel.error} />
    ) : (
      <ErrorMessage error={novel.error} onRetry={novel.reload} />
    )
  }

  const data = novel.data

  if (isEditing) {
    const initial = { title: data.title, genre: data.genre, status: data.status, synopsis: data.synopsis ?? '' }
    return (
      <>
        <h1 className="page-title">작품 수정</h1>
        <NovelForm
          initial={initial}
          submitLabel="수정 완료"
          onSubmit={async (values) => {
            const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== initial[key]))
            if (Object.keys(changes).length > 0) novel.setData(await novelsApi.update(novelId, changes))
            setIsEditing(false)
          }}
          onCancel={() => setIsEditing(false)}
        />
      </>
    )
  }

  const handleRemove = () => {
    if (!window.confirm(`'${data.title}' 작품을 삭제할까요? 모든 회차가 삭제됩니다. 되돌릴 수 없습니다.`)) return
    remove.run(async () => {
      await novelsApi.remove(novelId)
      navigate('/novels', { replace: true })
    })
  }

  return (
    <>
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link to="/novels">내 작품</Link> / <span>{data.title}</span>
      </nav>
      <h1 className="page-title">{data.title}</h1>
      <p className="post-meta">
        {data.nickname} · {GENRE_LABELS[data.genre]} · {NOVEL_STATUS_LABELS[data.status]} ·{' '}
        {formatServerDate(data.createdAt)} 등록
      </p>
      {data.synopsis && <p className="synopsis">{data.synopsis}</p>}
      <ErrorMessage error={remove.error} />
      <DeniedRedirect error={remove.error} />
      <div className="button-row">
        <Link to={`/novels/${novelId}/episodes/new`} className="btn btn-primary">
          새 회차
        </Link>
        <button type="button" className="btn" onClick={() => setIsEditing(true)}>
          작품 수정
        </button>
        <button type="button" className="btn danger" onClick={handleRemove} disabled={remove.busy}>
          작품 삭제
        </button>
      </div>

      <h2 className="sub-title">회차</h2>
      {episodes.loading && <Loading />}
      <ErrorMessage error={episodes.error} onRetry={episodes.reload} />
      {episodes.data?.length === 0 && <p className="empty">등록한 회차가 없습니다.</p>}
      <ul className="line-list">
        {episodes.data?.map((episode) => (
          <li key={episode.id}>
            <span className="badge">{episode.episodeNo}화</span>
            <Link to={`/novels/${novelId}/episodes/${episode.id}`}>{episode.title}</Link>
            <time>{formatServerDateTime(episode.updatedAt)}</time>
          </li>
        ))}
      </ul>
    </>
  )
}

// /novels, /novels/new, /novels/{id}, /novels/{id}/episodes/new, /novels/{id}/episodes/{episodeId}
function NovelRoutes({ segments }) {
  const [first, second, third, extra] = segments
  const isId = (value) => /^\d+$/.test(value ?? '')

  let content = <NotFoundPage />
  if (first === undefined) content = <MyNovels />
  else if (first === 'new' && second === undefined) content = <MyNovels isCreating />
  else if (isId(first) && second === undefined) content = <NovelDetail key={first} novelId={Number(first)} />
  else if (isId(first) && second === 'episodes' && extra === undefined) {
    const novelId = Number(first)
    if (third === 'new') content = <EpisodePage key={`${first}:new`} novelId={novelId} />
    else if (isId(third)) {
      content = <EpisodePage key={`${first}:${third}`} novelId={novelId} episodeId={Number(third)} />
    }
  }
  // 집필 공간(/novels/**)은 전부 보호 라우트입니다.
  return (
    <RequireLogin>
      <section className="page">{content}</section>
    </RequireLogin>
  )
}

export default NovelRoutes
