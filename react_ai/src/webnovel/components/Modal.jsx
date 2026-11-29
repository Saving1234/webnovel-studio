import { useEffect, useRef } from 'react'

// 기본 대화 상자 틀. actions에는 닫기 옆에 둘 버튼을 넣습니다.
function Modal({ title, actions, showClose = true, onClose, children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog ref={dialogRef} className="modal" onClose={onClose} aria-labelledby="modal-title">
      <h2 id="modal-title">{title}</h2>
      {children}
      {showClose && (
        <div className="button-row modal-actions">
          {actions}
          <button type="button" className="btn" onClick={() => dialogRef.current.close()}>
            닫기
          </button>
        </div>
      )}
    </dialog>
  )
}

export default Modal
