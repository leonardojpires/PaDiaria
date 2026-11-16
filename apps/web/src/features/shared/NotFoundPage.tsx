import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return <main className="not-found"><p className="auth-kicker">Erro 404</p><h1>Esta página ficou<br />pelo caminho.</h1><p>Não encontrámos o endereço que procurava.</p><Link className="button button-primary button-link" to="/">Voltar ao início <span aria-hidden="true">→</span></Link></main>;
}
