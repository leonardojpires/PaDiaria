import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

function AuthCard({ children, aside }: { children: ReactNode; aside: string }) {
  return <main className="auth-page"><section className="auth-panel"><div className="auth-aside"><span className="aside-flower" aria-hidden="true">✳</span><p>{aside}</p><span className="aside-note">Pequenos momentos,<br />grandes memórias.</span></div><div className="auth-content">{children}</div></section></main>;
}

function Message({ text, success = false }: { text: string; success?: boolean }) {
  return text ? <p className={success ? 'form-message success-message' : 'form-message error-message'} role={success ? 'status' : 'alert'}>{text}</p> : null;
}

export function LoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await login({ email: String(form.get('email')), password: String(form.get('password')) });
      navigate('/conta');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível iniciar sessão.');
    } finally {
      setBusy(false);
    }
  }

  return <AuthCard aside="Que bom que voltou."><p className="auth-kicker">A sua conta PaDiaria</p><h1>Entre e vamos<br />pôr a conversa em dia.</h1><p className="auth-intro">Use os seus dados para continuar.</p><Message text={error} />
    <form className="auth-form" onSubmit={submit}><label className="field"><span>E-mail</span><input name="email" type="email" autoComplete="email" required maxLength={255} placeholder="ola@exemplo.pt" /></label><label className="field"><span>Palavra-passe <Link to="/recuperar-palavra-passe">Esqueceu-se?</Link></span><input name="password" type="password" autoComplete="current-password" required /></label><button className="button button-primary full-width" disabled={busy}>{busy ? 'A entrar…' : 'Iniciar sessão'} <span aria-hidden="true">→</span></button></form>
    <p className="auth-switch">Ainda não tem conta? <Link to="/criar-conta">Criar conta</Link></p>
  </AuthCard>;
}

export function RegisterPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await register({ name: String(form.get('name')), email: String(form.get('email')), password: String(form.get('password')), phone: String(form.get('phone') || '') || null });
      navigate('/conta');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar a conta.');
    } finally {
      setBusy(false);
    }
  }

  return <AuthCard aside="Há lugar para mais um à mesa."><p className="auth-kicker">A sua conta PaDiaria</p><h1>Vamos começar<br />por nos conhecer?</h1><p className="auth-intro">Crie a sua conta. É simples e demora pouco.</p><Message text={error} />
    <form className="auth-form" onSubmit={submit}><label className="field"><span>Nome</span><input name="name" autoComplete="name" required maxLength={255} placeholder="O seu nome" /></label><label className="field"><span>E-mail</span><input name="email" type="email" autoComplete="email" required maxLength={255} placeholder="ola@exemplo.pt" /></label><label className="field"><span>Telefone <small>opcional</small></span><input name="phone" type="tel" autoComplete="tel" maxLength={20} placeholder="+351 900 000 000" /></label><label className="field"><span>Palavra-passe</span><input name="password" type="password" autoComplete="new-password" required minLength={12} aria-describedby="password-help" placeholder="Pelo menos 12 caracteres" /><small id="password-help">Use pelo menos 12 caracteres.</small></label><button className="button button-primary full-width" disabled={busy}>{busy ? 'A criar conta…' : 'Criar a minha conta'} <span aria-hidden="true">→</span></button></form>
    <p className="auth-switch">Já tem conta? <Link to="/entrar">Iniciar sessão</Link></p>
  </AuthCard>;
}

function ComingSoon({ title, aside, description, mode }: { title: ReactNode; aside: string; description: string; mode: 'email' | 'reset' }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'reset') {
      const form = new FormData(event.currentTarget);
      if (form.get('password') !== form.get('confirm-password')) {
        setError('As palavras-passe não coincidem.');
        return;
      }
    }
    setError('');
    setSent(true);
  }

  return <AuthCard aside={aside}><p className="auth-kicker">A sua conta PaDiaria</p><h1>{title}</h1><p className="auth-intro">{description}</p>
    {sent ? <Message success text="Esta funcionalidade ficará disponível em breve. Nenhuma alteração foi feita à sua conta." /> : <form className="auth-form" onSubmit={submit}>
      {mode === 'email' ? <label className="field"><span>E-mail</span><input name="email" type="email" autoComplete="email" required placeholder="ola@exemplo.pt" /></label> : <><label className="field"><span>Nova palavra-passe</span><input name="password" type="password" autoComplete="new-password" required minLength={12} /></label><label className="field"><span>Confirme a palavra-passe</span><input name="confirm-password" type="password" autoComplete="new-password" required minLength={12} /></label></>}
      <Message text={error} /><button className="button button-primary full-width">Continuar <span aria-hidden="true">→</span></button>
    </form>}
    <p className="coming-soon">Esta funcionalidade ainda não está ligada ao serviço.</p><p className="auth-switch"><Link to="/entrar">Voltar ao início de sessão</Link></p></AuthCard>;
}

export function ForgotPasswordPage() { return <ComingSoon title={<>Vamos encontrar<br />a sua conta.</>} aside="Acontece aos melhores." description="Indique o e-mail associado à sua conta." mode="email" />; }
export function ResetPasswordPage() { return <ComingSoon title={<>Escolha uma<br />palavra-passe nova.</>} aside="Uma palavra-passe nova, e seguimos." description="A reposição ainda não está disponível." mode="reset" />; }
export function VerifyEmailPage() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/entrar" replace />;
  return <AuthCard aside="Só mais um pequeno passo."><span className="confirmation-mark" aria-hidden="true">✓</span><p className="auth-kicker">Confirmação de e-mail</p><h1>O seu lugar<br />está quase pronto.</h1><p className="auth-intro">A confirmação de e-mail ainda não está ligada ao serviço.</p><Link className="button button-primary full-width button-link" to="/conta">Continuar <span aria-hidden="true">→</span></Link></AuthCard>;
}

export function AccountPage() {
  const { user, logout } = useAuth();
  const [error, setError] = useState('');
  if (!user) return <Navigate to="/entrar" replace />;
  async function submitLogout() {
    try {
      await logout();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível terminar sessão.');
    }
  }
  return <AuthCard aside="Bom ter-vos por cá."><p className="auth-kicker">A sua conta</p><h1>Olá, {user.name.split(' ')[0]}.</h1><p className="auth-intro">{user.email}</p><p className="auth-intro">Converse com o assistente e escolha os detalhes do seu bolo.</p><Link className="button button-primary full-width" to="/assistente">Configurar o meu bolo</Link><Message text={error} /><button className="button button-secondary full-width" onClick={() => void submitLogout()}>Terminar sessão</button></AuthCard>;
}
