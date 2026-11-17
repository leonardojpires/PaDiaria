import { Link } from 'react-router-dom';

const steps = [
  { number: '01', title: 'Conte-nos a sua ideia', text: 'Diga-nos para que ocasião é o bolo e quando precisa dele.' },
  { number: '02', title: 'Escolha os detalhes', text: 'Escolha o sabor, os recheios, a cobertura, o peso e o formato.' },
  { number: '03', title: 'A padaria confirma', text: 'A nossa equipa analisa o pedido e envia-lhe a confirmação por e-mail.' },
  { number: '04', title: 'Pague com segurança', text: 'Depois da confirmação, pode pagar com cartão através do link recebido.' },
];

export function HowItWorksPage() {
  return <main className="how-page">
    <header className="how-heading"><p className="dashboard-eyebrow">PaDiaria</p><h1>Como funciona</h1><p>Do primeiro pedido à confirmação da sua encomenda, em poucos passos.</p></header>
    <section className="how-steps" aria-label="Passos para encomendar">
      {steps.map(step => <article className="how-step" key={step.number}><span>{step.number}</span><div><h2>{step.title}</h2><p>{step.text}</p></div></article>)}
    </section>
    <div className="how-action"><Link className="button button-primary button-link" to="/assistente">Criar o meu bolo</Link></div>
  </main>;
}
