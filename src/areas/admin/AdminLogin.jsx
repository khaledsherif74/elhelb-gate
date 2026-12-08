import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import AuthCard, { errorText } from '../../components/AuthCard';
import { homeFor } from '../../components/RequireAuth';
import { useAdminLoginMutation } from '../../app/api';
import { useT } from '../../app/i18n';

export default function AdminLogin() {
  const { t } = useT();
  const user = useSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/admin';
  const [adminLogin, { isLoading }] = useAdminLoginMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await adminLogin({ email: email.trim(), password }).unwrap();
      navigate(from, { replace: true });
    } catch (err) {
      setPassword('');
      setError(errorText(t, err, { 400: 'invalidCredentials', 401: 'invalidCredentials', 403: 'suspended' }));
    }
  };

  return (
    <AuthCard title={t('adminLoginTitle')}>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="email">{t('email')}</label>
        <input id="email" className="inp" type="email" dir="ltr" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">{t('password')}</label>
        <input id="password" className="inp" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="auth-error" role="alert">{error}</div>
        <button className="btn" disabled={isLoading}>{isLoading ? t('loading') : t('signIn')}</button>
      </form>
    </AuthCard>
  );
}
