import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { ErrorMessage } from '../components/ApiStatus.jsx'
import FormField from '../components/FormField.jsx'
import Link from '../components/Link.jsx'
import { navigate, safeNext, useQuery } from '../hooks/usePath.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { PASSWORD_RULE, validateSignup } from '../utils/validation.js'

const EMPTY = { email: '', nickname: '', password: '', passwordConfirm: '', agree: false }

function SignupPage() {
  const next = safeNext(useQuery('next'))
  const { user, signup } = useAuth()
  const [values, setValues] = useState(EMPTY)
  const [touched, setTouched] = useState({})
  const { busy, error, run, clearError } = useSubmit()

  if (user) {
    return (
      <section className="auth-card">
        <h1 className="page-title">이미 로그인되어 있습니다</h1>
        <Link to={next} className="btn btn-primary">
          계속하기
        </Link>
      </section>
    )
  }

  // 서버의 필드별 메시지와 중복 에러(409)를 해당 입력칸 아래에 보여줍니다.
  const serverErrors = { ...error?.errors }
  if (error?.code === 'DUPLICATE_EMAIL') serverErrors.email = error.message
  if (error?.code === 'DUPLICATE_NICKNAME') serverErrors.nickname = error.message

  // 입력칸을 한 번 벗어난 뒤부터 실시간으로 오류를 보여줍니다.
  const found = validateSignup(values)
  const errorOf = (name) => serverErrors[name] || (touched[name] ? found[name] : '')

  const change = (name) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues({ ...values, [name]: value })
    clearError()
  }

  const blur = (name) => () => setTouched({ ...touched, [name]: true })

  const handleSubmit = (event) => {
    event.preventDefault()
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((key) => [key, true])))
    if (Object.keys(found).length > 0) return
    run(async () => {
      await signup({ email: values.email.trim(), password: values.password, nickname: values.nickname.trim() })
      navigate(next, { replace: true })
    })
  }

  const field = (name, label, props, hint) => (
    <FormField label={label} error={errorOf(name)} hint={hint}>
      {(fieldProps) => (
        <input {...fieldProps} {...props} value={values[name]} onChange={change(name)} onBlur={blur(name)} />
      )}
    </FormField>
  )

  return (
    <section className="auth-card">
      <p className="eyebrow">JOIN</p>
      <h1 className="page-title">작가 회원가입</h1>

      <form onSubmit={handleSubmit} noValidate>
        {field('email', '이메일', { type: 'email', autoComplete: 'email', maxLength: 100 })}
        {field('nickname', '필명', { autoComplete: 'nickname', maxLength: 30 }, '2~30자')}
        {field('password', '비밀번호', { type: 'password', autoComplete: 'new-password', maxLength: 64 }, PASSWORD_RULE)}
        {field('passwordConfirm', '비밀번호 확인', { type: 'password', autoComplete: 'new-password', maxLength: 64 })}

        <label className="checkbox">
          <input type="checkbox" checked={values.agree} onChange={change('agree')} onBlur={blur('agree')} />
          이용약관 및 개인정보 처리방침에 동의합니다. (필수)
        </label>
        {errorOf('agree') && (
          <p className="field-error" role="alert">
            {errorOf('agree')}
          </p>
        )}

        <ErrorMessage error={error} shownFields={['email', 'nickname', 'password']} />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '가입 중…' : '가입하기'}
        </button>
      </form>

      <p className="auth-switch">
        이미 회원이신가요? <Link to={`/login?next=${encodeURIComponent(next)}`}>로그인</Link>
      </p>
    </section>
  )
}

export default SignupPage
