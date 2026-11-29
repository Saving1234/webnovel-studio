import { useEffect, useRef, useState } from 'react'
import * as episodesApi from '../../api/episodes.js'
import { useAuth } from '../auth/useAuth.js'
import { ErrorMessage, Loading } from '../components/ApiStatus.jsx'
import FormField from '../components/FormField.jsx'
import Link from '../components/Link.jsx'
import { navigate, setLeaveGuard } from '../hooks/usePath.js'
import { useRequest } from '../hooks/useRequest.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { countChars, formatServerDateTime } from '../lib/format.js'
import AiRevision from './AiRevision.jsx'
import DeniedRedirect from './DeniedRedirect.jsx'
import { getMyNovel, isDenied } from './ownNovel.js'

const toForm = (episode) => ({
  episodeNo: String(episode?.episodeNo ?? ''),
  title: episode?.title ?? '',
  content: episode?.content ?? '',
})

function validate({ episodeNo, title, content }) {
  const errors = {}
  if (!/^\d+$/.test(episodeNo) || Number(episodeNo) < 1) errors.episodeNo = '회차 번호는 1 이상의 숫자입니다.'
  if (!title.trim()) errors.title = '제목을 입력해주세요.'
  if (!content.trim()) errors.content = '본문을 입력해주세요.'
  return errors
}

// 작가용 회차 편집기. episode가 없으면 새 회차입니다.
function EpisodeEditor({ novelId, episode, nextNo }) {
  const [saved, setSaved] = useState(episode)
  const [form, setForm] = useState(() => (episode ? toForm(episode) : { ...toForm(), episodeNo: String(nextNo) }))
  const [errors, setErrors] = useState({})
  const [isAiBusy, setIsAiBusy] = useState(false)
  const { busy, error, run } = useSubmit()

  const base = toForm(saved)
  const isDirty = saved
    ? Object.keys(base).some((key) => base[key] !== form[key])
    : !!(form.title || form.content)

  // 저장하지 않은 변경이나 진행 중인 AI 요청이 있으면 나가기 전에 확인합니다.
  const leaveRef = useRef('')
  useEffect(() => {
    leaveRef.current = isAiBusy
      ? 'AI 교정이 진행 중입니다. 나가면 결과를 받을 수 없습니다. 이동할까요?'
      : isDirty
        ? '저장하지 않은 변경이 있습니다. 버리고 이동할까요?'
        : ''
  })
  useEffect(() => {
    const warn = (event) => {
      if (!leaveRef.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    setLeaveGuard(() => !leaveRef.current || window.confirm(leaveRef.current))
    return () => {
      window.removeEventListener('beforeunload', warn)
      setLeaveGuard(null)
    }
  }, [])

  const change = (name) => (event) => {
    setForm({ ...form, [name]: event.target.value })
    setErrors({ ...errors, [name]: '' })
  }

  const apply = (next) => {
    setSaved(next)
    setForm(toForm(next))
  }

  // 저장에 성공하면 true. 수정은 바뀐 필드만 보냅니다.
  const save = async () => {
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return false

    const values = { episodeNo: Number(form.episodeNo), title: form.title.trim(), content: form.content }
    return run(async () => {
      if (!saved) {
        const created = await episodesApi.create(novelId, values)
        setLeaveGuard(null)
        navigate(`/novels/${novelId}/episodes/${created.id}`, { replace: true })
        return
      }
      const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== saved[key]))
      apply(Object.keys(changes).length > 0 ? await episodesApi.update(novelId, saved.id, changes) : saved)
    })
  }

  // AI는 서버에 저장된 원고를 기준으로 하므로 먼저 저장합니다.
  const saveIfDirty = async () => (isDirty ? save() : true)

  const remove = () => {
    if (!window.confirm(`'${saved.title}' 회차를 삭제할까요? 되돌릴 수 없습니다.`)) return
    run(async () => {
      await episodesApi.remove(novelId, saved.id)
      setLeaveGuard(null)
      navigate(`/novels/${novelId}`, { replace: true })
    })
  }

  // AI 수정 반영 뒤: 편집기 내용을 갱신하고, 서버가 계산한 글자 수를 다시 받습니다.
  const handleApplied = async (revisedContent) => {
    // 반영 직전에 저장했을 수 있으므로 최신 상태를 기준으로 본문만 바꿉니다.
    setSaved((prev) => ({ ...prev, content: revisedContent }))
    setForm((prev) => ({ ...prev, content: revisedContent }))
    try {
      apply(await episodesApi.get(novelId, saved.id))
    } catch {
      // 본문은 이미 반영됐습니다. 글자 수는 다음에 열 때 갱신됩니다.
    }
  }

  const serverErrors = { ...error?.errors }
  if (error?.code === 'DUPLICATE_EPISODE_NO') serverErrors.episodeNo = error.message
  const errorOf = (name) => errors[name] || serverErrors[name]
  const count = countChars(form.content)

  return (
    <>
      <form
        className="post-form episode-form"
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
        noValidate
      >
        <FormField label="회차 번호" error={errorOf('episodeNo')}>
          {(props) => (
            <input {...props} inputMode="numeric" value={form.episodeNo} onChange={change('episodeNo')} readOnly={isAiBusy} />
          )}
        </FormField>
        <FormField label="제목" error={errorOf('title')}>
          {(props) => (
            <input {...props} value={form.title} maxLength={200} onChange={change('title')} readOnly={isAiBusy} />
          )}
        </FormField>
        <FormField
          label="본문"
          error={errorOf('content')}
          hint={`공백 제외 ${count.withoutSpaces.toLocaleString()}자${
            saved ? ` · 서버 저장본 ${saved.charCount.toLocaleString()}자 (${formatServerDateTime(saved.updatedAt)})` : ''
          }`}
        >
          {(props) => (
            <textarea {...props} rows={22} value={form.content} onChange={change('content')} readOnly={isAiBusy} />
          )}
        </FormField>
        <ErrorMessage error={error} shownFields={['episodeNo', 'title', 'content']} />
        <DeniedRedirect error={error} />
        <div className="button-row">
          <button type="submit" className="btn btn-primary" disabled={busy || isAiBusy || (!!saved && !isDirty)}>
            {busy ? '저장 중…' : '저장'}
          </button>
          <Link to={`/novels/${novelId}`} className="btn">
            회차 목록
          </Link>
          {saved && (
            <button type="button" className="btn danger" onClick={remove} disabled={busy || isAiBusy}>
              삭제
            </button>
          )}
          {isDirty && <span className="muted small">저장하지 않은 변경이 있습니다.</span>}
        </div>
      </form>

      {saved && (
        <AiRevision
          novelId={novelId}
          episodeId={saved.id}
          saveIfDirty={saveIfDirty}
          onBusyChange={setIsAiBusy}
          onApplied={handleApplied}
        />
      )}
    </>
  )
}

function EpisodePage({ novelId, episodeId }) {
  const { user } = useAuth()
  const isNew = episodeId === undefined
  const { data, error, loading, reload } = useRequest(async () => {
    // 내 작품인지 먼저 확인한 뒤에 원고를 불러옵니다.
    const novel = await getMyNovel(novelId, user.id)
    const episode = isNew ? null : await episodesApi.get(novelId, episodeId)
    const list = isNew ? await episodesApi.list(novelId) : null
    return { novel, episode, nextNo: list ? Math.max(0, ...list.map((item) => item.episodeNo)) + 1 : null }
  }, `episode:${novelId}:${episodeId ?? 'new'}:${user.id}`)

  if (loading) return <Loading />
  if (error) {
    return isDenied(error) ? <DeniedRedirect error={error} /> : <ErrorMessage error={error} onRetry={reload} />
  }

  const { novel, episode, nextNo } = data

  return (
    <>
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link to={`/novels/${novelId}`}>{novel.title}</Link> / <span>{episode ? `${episode.episodeNo}화` : '새 회차'}</span>
      </nav>
      <h1 className="page-title">{episode ? '원고 편집기' : '새 회차'}</h1>
      <EpisodeEditor novelId={novelId} episode={episode} nextNo={nextNo} />
    </>
  )
}

export default EpisodePage
