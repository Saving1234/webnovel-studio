// 항목 이름(fields)과 값(values)을 짝지어 보여주는 정의 목록
function GuideSection({ title, fields, values }) {
  return (
    <section className="guide-section">
      <h3>{title}</h3>
      <dl>
        {fields.map((field, index) => (
          <div key={field}>
            <dt>{field}</dt>
            <dd>{values[index]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default GuideSection
