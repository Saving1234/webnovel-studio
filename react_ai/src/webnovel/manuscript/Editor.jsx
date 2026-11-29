import { COLORS, FONTS, readStyle, SIZES } from './store.js'

// 서식 바: 선택한 값은 이 문서 전체에 적용되고 바로 저장됩니다.
export function FormatBar({ style, onChange }) {
  const { font, size, color } = readStyle(style)
  const change = (name, value) => onChange({ font, size, color, [name]: value })

  return (
    <div className="ms-formatbar" role="group" aria-label="글자 서식">
      <label>
        글꼴
        <select value={font} onChange={(e) => change('font', e.target.value)}>
          {FONTS.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        크기
        <select value={size} onChange={(e) => change('size', Number(e.target.value))}>
          {SIZES.map((item) => (
            <option key={item} value={item}>
              {item}px
            </option>
          ))}
        </select>
      </label>
      <label>
        글자색
        <select value={color} onChange={(e) => change('color', e.target.value)}>
          {COLORS.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

// 가운데 편집기: 회색 바탕 위의 종이 한 장
export function Editor({ doc, onEdit, readOnly }) {
  const style = readStyle(doc.style)
  const textStyle = {
    fontFamily: FONTS.find((item) => item.key === style.font).family,
    fontSize: `${style.size}px`,
    color: COLORS.find((item) => item.key === style.color).value,
  }

  return (
    <div className="ms-page-wrap">
      <div className="ms-page">
        <div className="ms-title-row">
          <input
            className="ms-no"
            inputMode="numeric"
            value={doc.episodeNo}
            maxLength={6}
            onChange={(e) => onEdit({ episodeNo: e.target.value.trim() })}
            aria-label="회차 번호"
            readOnly={readOnly}
          />
          <span className="ms-no-unit">화</span>
          <input
            className="ms-title"
            value={doc.title}
            maxLength={200}
            onChange={(e) => onEdit({ title: e.target.value })}
            placeholder="제목"
            aria-label="회차 제목"
            readOnly={readOnly}
          />
        </div>
        <textarea
          className="ms-body"
          style={textStyle}
          value={doc.content}
          readOnly={readOnly}
          onChange={(e) => onEdit({ content: e.target.value })}
          placeholder="여기에 원고를 작성하세요."
          aria-label="원고 본문"
        />
      </div>
    </div>
  )
}

// 오른쪽 인스펙터: 시놉시스 카드, 문서 메모
export function Inspector({ doc, onEdit }) {
  return (
    <aside className="ms-inspector" aria-label="인스펙터">
      <p className="ms-pane-title">시놉시스</p>
      <textarea
        className="ms-synopsis"
        value={doc.synopsis}
        onChange={(e) => onEdit({ synopsis: e.target.value })}
        placeholder="이 문서의 줄거리를 짧게"
        aria-label="시놉시스"
      />
      <p className="ms-pane-title">문서 메모</p>
      <textarea
        className="ms-notes"
        value={doc.notes}
        onChange={(e) => onEdit({ notes: e.target.value })}
        placeholder="복선, 고칠 점 등"
        aria-label="문서 메모"
      />
    </aside>
  )
}
