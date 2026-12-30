import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Lock, Mail, LogIn, Eye, EyeOff } from 'lucide-react';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        setError('Email o contraseña incorrectos');
      } else if (error.message.includes('Email not confirmed')) {
        setError('Tu cuenta no está activada. Contacta al administrador.');
      } else {
        setError(error.message);
      }
      setLoading(false);
    } else {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="login-wrapper">
      {/* ── Panel izquierdo: Ilustración animada ── */}
      <div className="login-hero">
        <div className="hero-content">
          {/* Marca */}
          <div className="hero-brand">
            <div className="brand-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1"/>
                <circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
            </div>
            <span className="brand-name">Venty</span>
          </div>

          {/* Escena animada */}
          <div className="hero-scene">
            {/* Monitor/Tablet central */}
            <div className="device">
              <div className="device-screen">
                <div className="screen-header">
                  <div className="screen-dot red"></div>
                  <div className="screen-dot yellow"></div>
                  <div className="screen-dot green"></div>
                </div>
                <div className="screen-body">
                  {/* Mini dashboard animado */}
                  <div className="mini-chart">
                    <div className="mini-bar" style={{ height: '40%' }}></div>
                    <div className="mini-bar" style={{ height: '70%' }}></div>
                    <div className="mini-bar" style={{ height: '55%' }}></div>
                    <div className="mini-bar" style={{ height: '85%' }}></div>
                    <div className="mini-bar" style={{ height: '65%' }}></div>
                  </div>
                  <div className="mini-rows">
                    <div className="mini-row"></div>
                    <div className="mini-row short"></div>
                    <div className="mini-row"></div>
                  </div>
                </div>
              </div>
              <div className="device-stand"></div>
            </div>

            {/* Elementos flotantes */}
            {/* Gráfico de barras (arriba izquierda) */}
            <div className="float-item float-bars">
              <div className="bar b1"></div>
              <div className="bar b2"></div>
              <div className="bar b3"></div>
            </div>

            {/* Gráfico de dona (arriba derecha) */}
            <div className="float-item float-donut">
              <div className="donut"></div>
            </div>

            {/* Bolsa de compras (derecha) */}
            <div className="float-item float-bag">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
            </div>

            {/* Tarjeta de crédito (abajo izquierda) */}
            <div className="float-item float-card">
              <div className="card-chip"></div>
              <div className="card-line"></div>
            </div>

            {/* Tarjeta de crédito 2 (abajo derecha) */}
            <div className="float-item float-card2">
              <div className="card-chip"></div>
              <div className="card-line"></div>
            </div>

            {/* Moneda 1 */}
            <div className="float-item float-coin coin1">
              <span>$</span>
            </div>

            {/* Moneda 2 */}
            <div className="float-item float-coin coin2">
              <span>$</span>
            </div>

            {/* Moneda 3 */}
            <div className="float-item float-coin coin3">
              <span>$</span>
            </div>

            {/* Partículas decorativas */}
            <div className="particle p1"></div>
            <div className="particle p2"></div>
            <div className="particle p3"></div>
            <div className="particle p4"></div>
            <div className="particle p5"></div>
          </div>

          {/* Texto */}
          <div className="hero-text">
            <h2>Gestioná tus ventas<br/>de forma inteligente</h2>
            <p>La plataforma integral para tu punto de venta</p>
          </div>
        </div>

        {/* Fondo decorativo */}
        <div className="hero-bg-circle c1"></div>
        <div className="hero-bg-circle c2"></div>
        <div className="hero-bg-circle c3"></div>
      </div>

      {/* ── Panel derecho: Formulario ── */}
      <div className="login-form-panel">
        <div className="form-container">
          <div className="form-header">
            <h1>Iniciar Sesión</h1>
            
          </div>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Email</label>
              <div className="input-wrap">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="field">
              <label>Contraseña</label>
              <div className="input-wrap">
                <Lock size={18} className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="toggle-pass"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && <div className="error-msg">{error}</div>}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  <LogIn size={18} />
                  <span>Iniciar Sesión</span>
                </>
              )}
            </button>
          </form>

          
        </div>
      </div>
    </div>
  );
}