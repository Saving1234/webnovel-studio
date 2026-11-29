import { useState } from 'react'
import * as episodeAiApi from '../../api/episodeAi.js'
import { EDIT_STATUS_LABELS, EDIT_TYPE_LABELS } from '../../api/types.js'
import { ErrorMessage } from '../components/ApiStatus.jsx'
import { useSubmit } from '../hooks/useSubmit.js'
import DeniedRedirect from './DeniedRedirect.jsx'

const MAX_EDITS = 200

// AI 원고 교정: 미리보기(revise) → 수락할 항목 선택 → 반영(apply-edits)
function AiRevision({ novelId, episodeId, saveIfDirty, onBusyChange, onApplied }) {
  const [instruction, setInstruction] = useState('')
  const [review, setReview] = useState(null) // revise 응답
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

  const request = async () => {
    setResult('')
    if (!(await saveIfDirty())) return
    setReview(null)
    await withPhase('revise', async () => {
      const response = await episodeAiApi.revise(novelId, episodeId, { instruction: instruction.trim(), apply: false })
      setReview(response)
      setChecked(new Set())
    })
  }

  const accept = async () => {
    const edits = review.edits.filter((_, index) => checked.has(index))
    if (!(await saveIfDirty())) return
    await withPhase('apply', async () => {
      const response = await episodeAiApi.applyEdits(novelId, episodeId, edits)
      await onApplied(response.revisedContent)
      setReview(null)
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
  const aiFailed = error?.code === 'AI_CALL_FAILED'

  return (
    <section className="ai-panel" aria-label="AI 교정">
      <h2 className="sub-title">AI 교정</h2>
      <p className="muted small">서버에 저장된 원고를 기준으로 교정합니다. 수십 초에서 몇 분이 걸리고 비용이 발생합니다.</p>
      <textarea
        rows={2}
        value={instruction}
        maxLength={1000}
        onChange={(event) => setInstruction(event.target.value)}
        placeholder="추가 요청 (선택) 예) 대사를 더 자연스럽게"
        aria-label="AI 추가 요청"
        disabled={busy}
      />
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={request} disabled={busy}>
          {phase === 'revise' ? 'AI가 원고를 읽는 중…' : 'AI 교정'}
        </button>
        {phase === 'revise' && <span role="status" className="muted small">창을 닫지 말고 기다려 주세요.</span>}
      </div>

      {aiFailed ? (
        <div className="form-error" role="alert">
          AI 응답을 받지 못했습니다. 잠시 후 다시 시도해주세요.
          <div>
            <button type="button" className="btn btn-small" onClick={request}>
              다시 시도
            </button>
          </div>
        </div>
      ) : (
        <ErrorMessage error={error} />
      )}
      <DeniedRedirect error={error} />
      {result && <p role="status">{result}</p>}

      {review && (
        <>
          {review.summary && <p className="ai-summary">{review.summary}</p>}
          {review.edits.length === 0 && <p className="empty">고칠 부분을 찾지 못했습니다.</p>}
          <ul className="ai-edits">
            {review.edits.map((edit, index) => {
              const usable = edit.status === 'APPLIED'
              return (
                <li key={index} className={usable ? '' : 'is-disabled'}>
                  <label>
                    <input type="checkbox" checked={checked.has(index)} disabled={!usable || busy} onChange={() => toggle(index)} />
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
          {review.edits.length > 0 && (
            <div className="button-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={accept}
                disabled={busy || checked.size === 0 || checked.size > MAX_EDITS}
              >
                {phase === 'apply' ? '반영 중…' : `선택 항목 반영 (${checked.size})`}
              </button>
              {checked.size > MAX_EDITS && <span className="field-error">한 번에 {MAX_EDITS}개까지 반영할 수 있습니다.</span>}
            </div>
          )}
          <details>
            <summary>전체 비교 보기</summary>
            <div className="ai-compare">
              <div>
                <strong>교정 전</strong>
                <p>{review.originalContent}</p>
              </div>
              <div>
                <strong>모두 반영하면</strong>
                <p>{review.revisedContent}</p>
              </div>
            </div>
          </details>
        </>
      )}
    </section>
  )
}

export default AiRevision
