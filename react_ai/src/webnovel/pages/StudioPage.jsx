import { useRef, useState } from 'react'
import Link from '../components/Link.jsx'
import NovelWindow from '../components/NovelWindow.jsx'
import RequireLogin from '../components/RequireLogin.jsx'
import SavedList from '../components/SavedList.jsx'
import Sidebar from '../components/Sidebar.jsx'
import { useAuth } from '../auth/useAuth.js'
import { navigate } from '../hooks/usePath.js'
import { formatDateTime } from '../lib/format.js'
import { createStudioActions, getStudioStore, templateFor } from '../stores/studioStore.js'
import NotFoundPage from './NotFoundPage.jsx'

const MAX_IMPORT_BYTES = 1024 * 1024 // 1MB

function Overview({ folders, files }) {
  const recent = [...files].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)

  return (
    <>
      <p className="eyebrow">WRITING ROOM</p>
      <h1 className="page-title">집필실</h1>
      <p className="lead">
        캐릭터성·에피소드·전체 플롯·전개방식을 폴더별로 정리하세요. 폴더와 파일마다 주소가 달라서 즐겨찾기나
        새 탭으로 바로 열 수 있습니다.
      </p>

      <ul className="folder-grid">
        {folders.map((folder) => (
          <li key={folder.id}>
            <Link to={`/studio/${folder.id}`} className="folder-card">
              <strong>{folder.name}</strong>
              <span>{folder.description}</span>
              <small>파일 {files.filter((file) => file.folderId === folder.id).length}개</small>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="sub-title">최근 수정한 파일</h2>
      {recent.length === 0 ? (
        <p className="empty">아직 파일이 없습니다.</p>
      ) : (
        <ul className="line-list">
          {recent.map((file) => (
            <li key={file.id}>
              <span className="badge">{folders.find((folder) => folder.id === file.folderId)?.name}</span>
              <Link to={`/studio/${file.folderId}/${file.id}`}>{file.name}</Link>
              <time>{formatDateTime(file.updatedAt)}</time>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function FolderView({ folder, files, actions }) {
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [isRenaming, setIsRenaming] = useState(false)
  const [folderName, setFolderName] = useState(folder.name)
  const fileInputRef = useRef(null)

  const addFile = (event) => {
    event.preventDefault()
    const name = fileName.trim()
    if (!name) return setError('파일 이름을 입력해주세요.')
    if (name.length > 40) return setError('파일 이름은 40자까지 쓸 수 있습니다.')
    const file = actions.addFile(folder.id, name)
    if (!file) return setError('파일을 저장하지 못했습니다. 브라우저 저장 공간을 확인해주세요.')
    navigate(`/studio/${folder.id}/${file.id}`)
  }

  // 내 컴퓨터의 .txt / .md 파일을 폴더로 가져옵니다.
  const importFiles = async (event) => {
    const picked = [...event.target.files]
    event.target.value = '' // 같은 파일을 다시 고를 수 있게
    for (const item of picked) {
      if (!/\.(txt|md)$/i.test(item.name)) {
        setError(`${item.name}: .txt 또는 .md 파일만 가져올 수 있습니다.`)
        continue
      }
      if (item.size > MAX_IMPORT_BYTES) {
        setError(`${item.name}: 1MB 이하 파일만 가져올 수 있습니다.`)
        continue
      }
      const text = await item.text()
      if (!actions.addFile(folder.id, item.name.replace(/\.(txt|md)$/i, '').slice(0, 40), text)) {
        setError('파일을 저장하지 못했습니다. 브라우저 저장 공간을 확인해주세요.')
      }
    }
  }

  const rename = (event) => {
    event.preventDefault()
    const name = folderName.trim()
    if (!name || name.length > 20) return setError('폴더 이름은 1~20자로 입력해주세요.')
    actions.renameFolder(folder.id, name)
    setIsRenaming(false)
    setError('')
  }

  const removeFolder = () => {
    if (!window.confirm(`'${folder.name}' 폴더와 안의 파일 ${files.length}개를 삭제할까요? 되돌릴 수 없습니다.`)) return
    actions.removeFolder(folder.id)
    navigate('/studio')
  }

  const removeFile = (file) => {
    if (window.confirm(`'${file.name}' 파일을 삭제할까요? 되돌릴 수 없습니다.`)) actions.removeFile(file.id)
  }

  return (
    <>
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link to="/studio">집필실</Link> / <span>{folder.name}</span>
      </nav>

      <div className="folder-head">
        {isRenaming ? (
          <form className="inline-form" onSubmit={rename}>
            <input value={folderName} onChange={(e) => setFolderName(e.target.value)} aria-label="폴더 이름" autoFocus />
            <button type="submit" className="btn btn-small btn-primary">
              저장
            </button>
            <button type="button" className="btn btn-small" onClick={() => setIsRenaming(false)}>
              취소
            </button>
          </form>
        ) : (
          <h1 className="page-title">{folder.name}</h1>
        )}
        <div className="button-row">
          {!isRenaming && (
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                setFolderName(folder.name)
                setIsRenaming(true)
              }}
            >
              이름 바꾸기
            </button>
          )}
          <button type="button" className="btn btn-small danger" onClick={removeFolder}>
            폴더 삭제
          </button>
        </div>
      </div>
      <p className="muted">{folder.description}</p>

      <div className="file-tools">
        <form className="inline-form" onSubmit={addFile} noValidate>
          <input
            value={fileName}
            maxLength={50}
            onChange={(event) => {
              setFileName(event.target.value)
              setError('')
            }}
            placeholder="새 파일 이름 (예: 주인공 카드)"
            aria-label="새 파일 이름"
          />
          <button type="submit" className="btn btn-primary btn-small">
            새 파일
          </button>
        </form>
        <button type="button" className="btn btn-small" onClick={() => fileInputRef.current.click()}>
          파일 가져오기 (.txt, .md)
        </button>
        <input ref={fileInputRef} type="file" accept=".txt,.md,text/plain,text/markdown" multiple hidden onChange={importFiles} />
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      <SavedList folderId={folder.id} files={files} onRemove={removeFile} />
    </>
  )
}

function StudioWorkspace({ userId, folderId, fileId }) {
  const store = getStudioStore(userId)
  const { folders, files } = store.useStore()
  const actions = createStudioActions(store)

  const folder = folderId ? folders.find((item) => item.id === folderId) : null
  const file = fileId ? files.find((item) => item.id === fileId && item.folderId === folderId) : null
  const folderFiles = folder ? files.filter((item) => item.folderId === folder.id) : []

  let content
  if (!folderId) content = <Overview folders={folders} files={files} />
  else if (!folder) content = <NotFoundPage message="폴더가 없거나 삭제되었습니다." />
  else if (!fileId) content = <FolderView key={folder.id} folder={folder} files={folderFiles} actions={actions} />
  else if (!file) content = <NotFoundPage message="파일이 없거나 삭제되었습니다." />
  else {
    content = (
      <>
        <nav className="breadcrumb" aria-label="현재 위치">
          <Link to="/studio">집필실</Link> / <Link to={`/studio/${folder.id}`}>{folder.name}</Link> /{' '}
          <span>{file.name}</span>
        </nav>
        <NovelWindow
          key={file.id}
          file={file}
          folderName={folder.name}
          template={templateFor(folder.id)}
          onChange={(changes) => actions.updateFile(file.id, changes)}
          onRemove={() => {
            if (!window.confirm(`'${file.name}' 파일을 삭제할까요? 되돌릴 수 없습니다.`)) return
            actions.removeFile(file.id)
            navigate(`/studio/${folder.id}`)
          }}
        />
      </>
    )
  }

  return (
    <div className="studio">
      <Sidebar
        folders={folders}
        files={files}
        currentFolderId={folder?.id}
        onAddFolder={(name) => {
          const created = actions.addFolder(name)
          if (created) navigate(`/studio/${created.id}`)
          return !!created
        }}
      />
      <div className="studio-main">{content}</div>
    </div>
  )
}

// /studio, /studio/{폴더id}, /studio/{폴더id}/{파일id}
function StudioPage({ folderId, fileId }) {
  const { user } = useAuth()
  return (
    <RequireLogin>
      {user && <StudioWorkspace userId={user.id} folderId={folderId} fileId={fileId} />}
    </RequireLogin>
  )
}

export default StudioPage
