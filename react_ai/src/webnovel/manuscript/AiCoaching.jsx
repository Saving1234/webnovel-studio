import { useState } from 'react'
import * as episodeAiApi from '../../api/episodeAi.js'
import { EDIT_STATUS_LABELS, EDIT_TYPE_LABELS } from '../../api/types.js'
import { ErrorMessage } from '../components/ApiStatus.jsx'
import Modal from '../components/Modal.jsx'
import { useSubmit } from '../hooks/useSubmit.js'

const MAX_EDITS = 200

// AI 코칭(revise, 비용 발생) → 미리보기(요청 없음) → 반영(apply-edits, 서버 원고에 저장)
function AiCoaching({ novelId, episodeId, disabledReason, saveIfDirty, onBusyChange, onApplied }) {
  const [instruction, setInstruction] = useState('')
  const [review, setReview] = useState(null) // revise 응답
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [checked, setChecked] = useState(() => new Set())
  const [result, setResult] = useState('')
  const [phase, setPhase] = useState('') // '' | 'revise' | 'apply'
  const { busy, error, run } = useSubmit()

  const withPhase = (name, task) =>
    run(async () => {
      setPhase(name)
      onBusyChange(true)
      try {
        await task()
      } finally {
        setPhase('')
        onBusyChange(false)
      }
    })

  // 서버는 저장된 원고를 기준으로 교정하므로, 저장하지 않은 수정이 있으면 먼저 저장합니다.
  const coach = async () => {
    setResult('')
    if (!(await saveIfDirty())) return
    setReview(null)
    await withPhase('revise', async () => {
      const response = await episodeAiApi.revise(novelId, episodeId, { instruction: instruction.trim(), apply: false })
      setReview(response)
      setChecked(new Set())
    })
  }

  const apply = async () => {
    const edits = review.edits.filter((_, index) => checked.has(index))
    if (!(await saveIfDirty())) return
    await withPhase('apply', async () => {
      const response = await episodeAiApi.applyEdits(novelId, episodeId, edits)
      await onApplied(response)
      setReview(null)
      setIsPreviewOpen(false)
      setResult(`${response.appliedCount}개를 반영했고 ${response.skippedCount}개를 건너뛰었습니다.`)
    })
  }

  const toggle = (index) => {
    const next = new Set(checked)
    if (next.has(index)) next.delete(index)
    else next.add(index)
    setChecked(next)
  }

  // 502 AI_CALL_FAILED: 원고는 바뀌지 않으며 다시 시도할 수 있습니다.
  const errorView =
    error?.code === 'AI_CALL_FAILED' ? (
      <div className="form-error" role="alert">
        AI 응답을 받지 못했습니다. 잠시 후 다시 시도해주세요.{' '}
        <button type="button" className="ms-button" onClick={coach} disabled={busy}>
          다시 시도
        </button>
      </div>
    ) : (
      <ErrorMessage error={error} />
    )

  return (
    <>
      <div className="ms-ai" role="group" aria-label="AI 코칭">
        <input
          value={instruction}
          maxLength={1000}
          onChange={(event) => setInstruction(event.target.value)}
          placeholder="AI에게 추가 요청 (선택) 예) 대사를 더 자연스럽게"
          aria-label="AI 추가 요청"
          disabled={busy || !!disabledReason}
        />
        <button type="button" className="ms-button ms-ai-button" onClick={coach} disabled={busy || !!disabledReason}>
          {phase === 'revise' ? 'AI가 원고를 읽는 중…' : 'AI 코칭'}
        </button>
        {review && (
          <button type="button" className="ms-button ms-primary" onClick={() => setIsPreviewOpen(true)} disabled={busy}>
            미리보기 ({review.edits.length})
          </button>
        )}
        <span className="ms-ai-status" role="status">
          {disabledReason ||
            (phase === 'revise'
              ? '수십 초에서 몇 분 걸립니다. 그동안 편집이 잠깁니다.'
              : result || (review ? '코칭 결과가 도착했습니다. 미리보기에서 반영할 항목을 고르세요.' : '누를 때마다 비용이 발생합니다.'))}
        </span>
      </div>
      {!isPreviewOpen && error && <div className="ms-error">{errorView}</div>}

      {isPreviewOpen && review && (
        <Modal
          title="AI 코칭 미리보기"
          onClose={() => setIsPreviewOpen(false)}
          actions={
            review.edits.length > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={apply}
                disabled={busy || checked.size === 0 || checked.size > MAX_EDITS}
              >
                {phase === 'apply' ? '반영 중…' : `선택 항목 반영 (${checked.size})`}
              </button>
            )
          }
        >
          <div className="ms-preview">
            {review.summary && <p className="ai-summary">{review.summary}</p>}
            {review.edits.length === 0 && <p className="empty">고칠 부분을 찾지 못했습니다.</p>}
            <ul className="ai-edits">
              {review.edits.map((edit, index) => {
                const usable = edit.status === 'APPLIED'
                return (
                  <li key={index} className={usable ? '' : 'is-disabled'}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked.has(index)}
                        disabled={!usable || busy}
                        onChange={() => toggle(index)}
                      />
                      {edit.type && <span className="badge">{EDIT_TYPE_LABELS[edit.type] ?? edit.type}</span>}
                      {!usable && <span className="small">{EDIT_STATUS_LABELS[edit.status] ?? edit.status}</span>}
                    </label>
                    <del>{edit.original}</del>
                    <ins>{edit.revised || '(문장 삭제)'}</ins>
                    {edit.reason && <p className="muted small">{edit.reason}</p>}
                  </li>
                )
              })}
            </ul>
            {checked.size > MAX_EDITS && <p className="field-error">한 번에 {MAX_EDITS}개까지 반영할 수 있습니다.</p>}
            <details>
              <summary>전체 비교 보기</summary>
              <div className="ai-compare">
                <div>
                  <strong>코칭 전</strong>
                  <p>{review.originalContent}</p>
                </div>
                <div>
                  <strong>모두 반영하면</strong>
                  <p>{review.revisedContent}</p>
                </div>
              </div>
            </details>
            {errorView}
            <p className="muted small">‘선택 항목 반영’을 누르면 서버 원고에 바로 저장됩니다.</p>
          </div>
        </Modal>
      )}
    </>
  )
}

export default AiCoaching
