import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const steps = [
  ['01', 'Conte-nos a sua ideia', 'Diga-nos para que ocasião é o bolo e como gostava que fosse.'],
  ['02', 'Escolha os detalhes', 'Combine sabores, recheios e cobertura ao seu gosto.'],
  ['03', 'Acompanhamos consigo', 'A padaria confirma a encomenda e mantém-no a par.'],
];

export function LandingPage() {
  const { user } = useAuth();

  return <main>
    <section className="hero-section">
      <div className="hero-copy">
        <p className="eyebrow"><span aria-hidden="true">✳</span> Um bolo com a sua história</p>
        <h1>Há sempre um motivo para <em>juntar à mesa.</em></h1>
        <p className="hero-description">Diga-nos o que está a celebrar. Nós ajudamos a imaginar o bolo; a nossa padaria trata do resto, com todo o cuidado.</p>
        <div className="hero-actions"><Link className="button button-primary" to={user ? "/assistente" : "/criar-conta"}>Começar a minha encomenda <span aria-hidden="true">→</span></Link><Link className="text-link" to="/entrar">Já tenho conta <span aria-hidden="true">↗</span></Link></div>
        <p className="hero-footnote"><span aria-hidden="true">✳</span> Feito à medida, para partilhar.</p>
      </div>
      <div className="cake-scene" role="img" aria-label="Ilustração de um bolo de celebração com velas">
        <div className="scene-sun" /><div className="scene-label">feito com<br />tempo &amp; carinho</div><div className="cake-plate" />
        <div className="cake cake-bottom"><i className="frosting-drip drip-one" /><i className="frosting-drip drip-two" /><i className="frosting-drip drip-three" /><i className="berry berry-one" /><i className="berry berry-two" /><i className="berry berry-three" /></div>
        <div className="cake cake-top"><i className="top-icing" /><i className="candle candle-one" /><i className="candle candle-two" /><i className="candle candle-three" /></div>
        <span className="scene-sparkle sparkle-one" aria-hidden="true">✳</span><span className="scene-sparkle sparkle-two" aria-hidden="true">✦</span><span className="scene-sparkle sparkle-three" aria-hidden="true">✳</span><span className="scene-caption">um bocadinho de festa</span>
      </div>
    </section>
    <section className="steps-section" id="como-funciona" aria-labelledby="steps-title">
      <div className="section-heading"><p className="eyebrow">Simples como deve ser</p><h2 id="steps-title">Da primeira ideia ao<br className="mobile-only" /> primeiro pedaço.</h2></div>
      <div className="steps-grid">{steps.map(([number, title, text]) => <article className="step-card" key={number}><span className="step-number">{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>
    <section className="closing-section"><p>As melhores celebrações começam com uma boa conversa.</p><Link to={user ? "/assistente" : "/criar-conta"}>Vamos conversar? <span aria-hidden="true">→</span></Link></section>
  </main>;
}
