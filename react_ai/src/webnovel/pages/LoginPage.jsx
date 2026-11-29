import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { ErrorMessage } from '../components/ApiStatus.jsx'
import FormField from '../components/FormField.jsx'
import Link from '../components/Link.jsx'
import { navigate, safeNext, useQuery } from '../hooks/usePath.js'
import { useSubmit } from '../hooks/useSubmit.js'
import { validateLogin } from '../utils/validation.js'

function LoginPage() {
  const next = safeNext(useQuery('next'))
  const { user, login } = useAuth()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const { busy, error, run, clearError } = useSubmit()

  if (user) {
    return (
      <section className="auth-card">
        <h1 className="page-title">이미 로그인되어 있습니다</h1>
        <p>{user.nickname} 작가님, 반갑습니다.</p>
        <Link to={next} className="btn btn-primary">
          계속하기
        </Link>
      </section>
    )
  }

  const change = (name) => (event) => {
    setValues({ ...values, [name]: event.target.value })
    if (errors[name]) setErrors({ ...errors, [name]: '' })
    clearError()
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const found = validateLogin(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    run(async () => {
      await login({ email: values.email.trim(), password: values.password })
      navigate(next, { replace: true })
    })
  }

  return (
    <section className="auth-card">
      <p className="eyebrow">SIGN IN</p>
      <h1 className="page-title">로그인</h1>

      <form onSubmit={handleSubmit} noValidate>
        <FormField label="이메일" error={errors.email || error?.errors.email}>
          {(props) => <input {...props} type="email" autoComplete="email" value={values.email} onChange={change('email')} />}
        </FormField>
        <FormField label="비밀번호" error={errors.password || error?.errors.password}>
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="current-password"
              value={values.password}
              onChange={change('password')}
            />
          )}
        </FormField>

        <ErrorMessage error={error} shownFields={['email', 'password']} />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '확인 중…' : '로그인'}
        </button>
      </form>

      <p className="auth-switch">
        아직 회원이 아니신가요? <Link to={`/signup?next=${encodeURIComponent(next)}`}>회원가입</Link>
      </p>
    </section>
  )
}

export default LoginPage
