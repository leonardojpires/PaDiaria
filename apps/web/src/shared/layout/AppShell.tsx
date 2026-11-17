import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    navigate('/');
  }

  return <div className="site-shell">
    <a className="skip-link" href="#conteudo">Saltar para o conteúdo</a>
    <header className="site-header"><div className="header-inner">
      <Link className="brand" to="/" onClick={() => setMenuOpen(false)} aria-label="PaDiaria, página inicial"><span className="brand-icon" aria-hidden="true">p</span><span>PaDiaria</span></Link>
      <button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="main-navigation" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
      <nav id="main-navigation" className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navegação principal">
        <Link to="/como-funciona" onClick={() => setMenuOpen(false)}>Como funciona</Link>
        {user ? <>
          <Link to="/assistente" onClick={() => setMenuOpen(false)}>Criar o meu bolo</Link>
          {user.role !== 'customer' && <Link to="/painel" onClick={() => setMenuOpen(false)}>Painel da padaria</Link>}
          <div className="profile-menu">
            <button className="nav-profile" type="button" aria-expanded={profileMenuOpen} aria-haspopup="true" onClick={() => setProfileMenuOpen(!profileMenuOpen)}>{user.name.split(' ')[0]} <span aria-hidden="true">⌄</span></button>
            {profileMenuOpen && <div className="profile-menu-items">
              <Link to="/conta" onClick={() => { setProfileMenuOpen(false); setMenuOpen(false); }}>A minha conta</Link>
              <button className="nav-logout" type="button" onClick={() => void handleLogout()}>Terminar sessão</button>
            </div>}
          </div>
        </> : <>
          <Link to="/entrar" onClick={() => setMenuOpen(false)}>Iniciar sessão</Link>
          <Link className="nav-cta" to="/criar-conta" onClick={() => setMenuOpen(false)}>Criar conta <span aria-hidden="true">↗</span></Link>
        </>}
      </nav>
    </div></header>
    <div id="conteudo" tabIndex={-1}><Outlet /></div>
    <footer className="site-footer"><Link className="brand footer-brand" to="/"><span className="brand-icon" aria-hidden="true">p</span><span>PaDiaria</span></Link><p>Bolos com tempo, cuidado e um toque seu.</p><span className="footer-copy">© 2026 PaDiaria</span></footer>
  </div>;
}


