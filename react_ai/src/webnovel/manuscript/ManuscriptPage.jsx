import { useEffect, useRef, useState } from 'react'
import * as episodesApi from '../../api/episodes.js'
import * as novelsApi from '../../api/novels.js'
import { useAuth } from '../auth/useAuth.js'
import { ErrorMessage, Loading } from '../components/ApiStatus.jsx'
import RequireLogin from '../components/RequireLogin.jsx'
import { navigate, setLeaveGuard, useQuery } from '../hooks/usePath.js'
import { useRequest } from '../hooks/useRequest.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { countChars, formatServerDateTime } from '../lib/format.js'
import AiCoaching from './AiCoaching.jsx'
import Binder from './Binder.jsx'
import Corkboard from './Corkboard.jsx'
import { Editor, FormatBar, Inspector } from './Editor.jsx'
import { createLocalActions, episodeKey, getLocalStore, isNewId } from './store.js'
import './manuscript.css'

const TEXT_FIELDS = ['episodeNo', 'title', 'content']
const toBase = (episode) => ({ episodeNo: String(episode.episodeNo), title: episode.title, content: episode.content })

// 서버 규칙: 회차 번호 1 이상, 제목·본문 필수
function validate(view) {
  if (!/^\d+$/.test(view.episodeNo) || Number(view.episodeNo) < 1) return '회차 번호는 1 이상의 숫자로 입력해주세요.'
  if (!view.title.trim() || !view.content.trim()) return '제목과 본문을 입력해야 저장됩니다.'
  return ''
}

const docLabel = (item) => `${item.episodeNo || '?'}화 · ${item.title || '제목 없음'}`

function Workspace({ userId, folderId, docId }) {
  const local = getLocalStore(userId)
  const { docs: metas, newDocs } = local.useStore()
  const actions = createLocalActions(local)
  const [showInspector, setShowInspector] = useState(true)
  const [isAiBusy, setIsAiBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const submit = useSubmit()
  const wasDenied = useQuery('denied') === '1'

  // ── 서버 데이터: 폴더 = 내 작품, 문서 = 회차 ──
  const novels = useRequest(novelsApi.list, `ms-novels:${userId}`)
  const novelId = folderId !== undefined ? Number(folderId) : novels.data?.[0]?.id
  const novel = novels.data?.find((item) => item.id === novelId) ?? null
  const episodes = useRequest(
    () => (novel ? episodesApi.list(novel.id) : Promise.resolve([])),
    `ms-episodes:${novel?.id}`,
  )
  const isNew = isNewId(docId)
  const episodeId = docId !== undefined && !isNew ? Number(docId) : null
  const detail = useRequest(
    () => (novel && Number.isInteger(episodeId) ? episodesApi.get(novel.id, episodeId) : Promise.resolve(null)),
    `ms-episode:${novel?.id}:${episodeId}`,
  )

  // ── 지금 열린 문서 = 서버 원고 + 저장 전 수정(브라우저) ──
  const newDoc = isNew ? newDocs.find((item) => item.id === docId && item.novelId === novel?.id) : null
  const key = isNew ? docId : Number.isInteger(episodeId) ? episodeKey(episodeId) : null
  const meta = (key && metas[key]) || {}
  const base = detail.data ? toBase(detail.data) : null
  const view = isNew ? (newDoc ?? null) : base ? { ...base, ...meta.draft } : null
  const isDirty = isNew ? !!(newDoc?.title || newDoc?.content) : !!base && TEXT_FIELDS.some((f) => base[f] !== view[f])
  const problem = view ? validate(view) : ''

  // 내 작품 목록에 없는 작품, 없는 회차, 남의 작품(403)은 목록 화면으로 보내고 안내합니다.
  const denied =
    (novels.data && folderId !== undefined && !novel) ||
    (episodeId !== null && !Number.isInteger(episodeId)) ||
    (novel && isNew && !newDoc) ||
    detail.error?.status === 403 ||
    detail.error?.status === 404
  useEffect(() => {
    if (denied) navigate('/manuscript?denied=1', { replace: true })
  }, [denied])

  // 저장 버튼(Ctrl+S): 새 문서는 회차 등록(POST), 이미 있는 회차는 회차 수정(PATCH, 바뀐 값만)
  const save = async () => {
    if (!view || !isDirty) return true
    if (problem) {
      setNotice(problem)
      return false
    }
    setNotice('')
    const values = { episodeNo: Number(view.episodeNo), title: view.title.trim(), content: view.content }
    return submit.run(async () => {
      if (isNew) {
        const created = await episodesApi.create(novel.id, values)
        actions.promote(newDoc.id, created.id)
        navigate(`/manuscript/${novel.id}/${created.id}`, { replace: true })
      } else {
        const original = detail.data
        const changes = Object.fromEntries(Object.entries(values).filter(([field, value]) => value !== original[field]))
        if (Object.keys(changes).length > 0) detail.setData(await episodesApi.update(novel.id, original.id, changes))
        actions.clearDraft(key)
      }
      episodes.reload()
    })
  }
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyS') return
      event.preventDefault()
      saveRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 서버에 저장하지 않은 수정이나 진행 중인 AI 코칭이 있으면 창을 닫을 때 알려줍니다.
  // (저장 전 수정은 브라우저에 남아 있으므로 사이트 안 이동은 막지 않습니다.)
  const needsWarning = isDirty || isAiBusy
  useEffect(() => {
    if (!needsWarning) return
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [needsWarning])

  useEffect(() => {
    if (!isAiBusy) return
    setLeaveGuard(() => window.confirm('AI 코칭이 진행 중입니다. 나가면 결과를 받을 수 없습니다. 이동할까요?'))
    return () => setLeaveGuard(null)
  }, [isAiBusy])

  if (novels.loading) {
    return (
      <div className="scriv">
        <Loading />
      </div>
    )
  }
  if (novels.error) return <ErrorMessage error={novels.error} onRetry={novels.reload} />

  // ── 바인더·코르크보드에 보일 문서 목록 (서버 회차 + 아직 등록 안 한 새 문서) ──
  const items = [
    ...(episodes.data ?? []).map((episode) => {
      const local = metas[episodeKey(episode.id)] ?? {}
      return {
        id: String(episode.id),
        episodeNo: local.draft?.episodeNo ?? String(episode.episodeNo),
        title: local.draft?.title ?? episode.title,
        synopsis: local.synopsis,
        updatedAt: episode.updatedAt,
        isDirty: !!local.draft && Object.keys(local.draft).length > 0,
      }
    }),
    ...newDocs
      .filter((item) => item.novelId === novel?.id)
      .map((item) => ({ ...item, synopsis: metas[item.id]?.synopsis, isNew: true })),
  ].sort((a, b) => (Number(a.episodeNo) || 0) - (Number(b.episodeNo) || 0))

  const addDoc = () => {
    const numbers = [...(episodes.data ?? []).map((e) => e.episodeNo), ...items.map((i) => Number(i.episodeNo) || 0)]
    const created = actions.addNew(novel.id, Math.max(0, ...numbers) + 1, meta.style)
    if (created) navigate(`/manuscript/${novel.id}/${created.id}`)
  }

  const removeDoc = () => {
    if (isNew) {
      if (!window.confirm(`'${docLabel(view)}' 문서를 삭제할까요? 서버에 등록하지 않은 문서입니다.`)) return
      navigate(`/manuscript/${novel.id}`, { replace: true })
      actions.removeNew(newDoc.id)
      return
    }
    if (!window.confirm(`'${docLabel(view)}' 회차를 삭제할까요? 서버에서 삭제되며 되돌릴 수 없습니다.`)) return
    submit.run(async () => {
      await episodesApi.remove(novel.id, episodeId)
      navigate(`/manuscript/${novel.id}`, { replace: true })
      actions.removeKey(key)
      episodes.reload()
    })
  }

  const revert = () => {
    if (window.confirm('서버에 저장된 내용으로 되돌릴까요?')) actions.clearDraft(key)
  }

  const edit = (changes) => {
    setNotice('')
    const text = Object.fromEntries(Object.entries(changes).filter(([field]) => TEXT_FIELDS.includes(field)))
    const extra = Object.fromEntries(Object.entries(changes).filter(([field]) => !TEXT_FIELDS.includes(field)))
    if (Object.keys(text).length > 0) {
      if (isNew) actions.editNew(newDoc.id, text)
      else actions.editDraft(key, text)
    }
    if (Object.keys(extra).length > 0) actions.setMeta(key, extra)
  }

  const removeFolder = () => {
    if (!window.confirm(`'${novel.title}' 작품을 삭제할까요? 모든 회차가 서버에서 삭제되며 되돌릴 수 없습니다.`)) return
    submit.run(async () => {
      await novelsApi.remove(novel.id)
      novels.setData(novels.data.filter((item) => item.id !== novel.id))
      navigate('/manuscript', { replace: true })
    })
  }

  // AI 코칭이 반영되면 서버 원고가 바뀌었으므로 편집기를 서버 내용으로 맞춥니다.
  const handleApplied = async (response) => {
    detail.setData({ ...detail.data, content: response.revisedContent })
    actions.clearDraft(key)
    try {
      detail.setData(await episodesApi.get(novel.id, episodeId)) // 서버가 다시 센 글자 수
    } catch {
      // 본문은 이미 반영됐습니다. 글자 수는 다음에 열 때 갱신됩니다.
    }
    episodes.reload()
  }

  const locked = submit.busy || isAiBusy
  const count = view ? countChars(view.content) : null
  const editorView = view && { ...view, synopsis: meta.synopsis ?? '', notes: meta.notes ?? '', style: meta.style }

  let main
  if (view) main = <Editor doc={editorView} onEdit={edit} readOnly={locked} />
  else if (docId !== undefined) {
    main = detail.error && !denied ? <ErrorMessage error={detail.error} onRetry={detail.reload} /> : <Loading />
  } else if (novel) {
    main = (
      <Corkboard
        key={novel.id}
        novel={novel}
        items={items}
        loading={episodes.loading}
        error={episodes.error}
        onRetry={episodes.reload}
        busy={submit.busy}
        onRename={(title) =>
          submit.run(async () => {
            const updated = await novelsApi.update(novel.id, { title })
            novels.setData(novels.data.map((item) => (item.id === updated.id ? updated : item)))
          })
        }
        onRemoveFolder={removeFolder}
      />
    )
  } else main = <p className="empty">작품(폴더)이 없습니다. 바인더 아래에서 새 작품을 만들어주세요.</p>

  return (
    <div className="scriv">
      <div className="ms-toolbar" role="toolbar" aria-label="원고 도구">
        <div className="button-row">
          <button type="button" className="ms-button" onClick={addDoc} disabled={!novel || episodes.loading || locked}>
            ＋ 새 문서
          </button>
          {view && (
            <>
              <button
                type="button"
                className="ms-button ms-primary"
                onClick={save}
                disabled={!isDirty || !!problem || locked}
                title={problem || 'Ctrl+S'}
              >
                {submit.busy ? '저장 중…' : '저장'}
              </button>
              {!isNew && (
                <button type="button" className="ms-button" onClick={revert} disabled={!isDirty || locked}>
                  되돌리기
                </button>
              )}
              <button type="button" className="ms-button ms-danger" onClick={removeDoc} disabled={locked}>
                삭제
              </button>
            </>
          )}
        </div>
        <div className="button-row">
          <div className="ms-segment" role="group" aria-label="보기 방식">
            <button
              type="button"
              aria-pressed={docId !== undefined}
              disabled={docId === undefined && items.length === 0}
              onClick={() => docId === undefined && navigate(`/manuscript/${novel.id}/${items[0].id}`)}
            >
              편집기
            </button>
            <button
              type="button"
              aria-pressed={docId === undefined}
              disabled={!novel}
              onClick={() => navigate(`/manuscript/${novel.id}`)}
            >
              코르크보드
            </button>
          </div>
          {view && (
            <button
              type="button"
              className="ms-button"
              aria-pressed={showInspector}
              onClick={() => setShowInspector((open) => !open)}
            >
              ⓘ 인스펙터
            </button>
          )}
        </div>
      </div>

      {view && <FormatBar style={meta.style} onChange={(style) => actions.setMeta(key, { style })} />}
      {view && (
        <AiCoaching
          key={key}
          novelId={novel.id}
          episodeId={isNew ? null : episodeId}
          disabledReason={isNew ? '저장해서 회차를 등록한 뒤에 쓸 수 있습니다.' : ''}
          saveIfDirty={() => saveRef.current()}
          onBusyChange={setIsAiBusy}
          onApplied={handleApplied}
        />
      )}

      {wasDenied && (
        <p className="form-error ms-error" role="alert">
          접근할 수 없는 작품이나 회차입니다.
        </p>
      )}
      {notice && (
        <p className="form-error ms-error" role="alert">
          {notice}
        </p>
      )}
      {submit.error && (
        <div className="ms-error">
          <ErrorMessage error={submit.error} />
        </div>
      )}

      <div className={`ms-columns ${view && showInspector ? 'has-inspector' : ''}`}>
        <Binder
          novels={novels.data}
          novelId={novel?.id}
          items={items}
          docId={docId}
          label={docLabel}
          onAddFolder={async (values) => {
            // 목록을 다시 받기 전에 이동하면 '없는 작품'으로 보이므로 응답을 바로 목록에 넣습니다.
            const created = await novelsApi.create(values)
            novels.setData([created, ...novels.data])
            navigate(`/manuscript/${created.id}`)
          }}
        />
        {main}
        {view && showInspector && <Inspector doc={editorView} onEdit={edit} />}
      </div>

      <p className="ms-footer" aria-live="polite">
        {view ? (
          <>
            <span>
              공백 포함 {count.withSpaces.toLocaleString()}자 · 공백 제외 {count.withoutSpaces.toLocaleString()}자
            </span>
            <span>
              {isNew
                ? `● 서버에 아직 없음 — ${problem || '저장(Ctrl+S)하면 회차로 등록됩니다.'}`
                : isDirty
                  ? `● 저장하지 않은 수정 있음 — ${problem || 'Ctrl+S로 저장'}`
                  : `서버에 저장됨 ${formatServerDateTime(detail.data.updatedAt)} · 서버 글자 수 ${detail.data.charCount.toLocaleString()}자`}
            </span>
          </>
        ) : (
          <span>{novel ? `회차 ${items.length}개` : ''}</span>
        )}
      </p>
    </div>
  )
}

// /manuscript, /manuscript/{novelId}, /manuscript/{novelId}/{episodeId 또는 새 문서 id}
function ManuscriptPage({ folderId, docId }) {
  const { user } = useAuth()
  return (
    <RequireLogin>
      {user && <Workspace key={user.id} userId={user.id} folderId={folderId} docId={docId} />}
    </RequireLogin>
  )
}

export default ManuscriptPage
