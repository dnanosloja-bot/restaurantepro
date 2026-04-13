'use client';

import { useState } from 'react';
import { API_URL, saveAuth } from '../../lib/auth';

const card = {
  background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)',
  border: '1px solid #1d2635',
  borderRadius: 22,
  padding: 26,
  boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
};

export default function LoginPage() {
  const [email, setEmail] = useState('admin@demo.com');
  const [password, setPassword] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Não foi possível entrar.');
      saveAuth(json.token, json.user);
      window.location.href = '/admin';
    } catch (err) {
      setError(err.message || 'Erro ao entrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        <div style={{ marginBottom: 18 }}>
          <div style={{ color: '#8fa3c7', textTransform: 'uppercase', fontSize: 13, fontWeight: 700 }}>RestaurantePro V8</div>
          <h1 style={{ fontSize: 42, margin: '8px 0 0 0' }}>Entrar no painel</h1>
          <p style={{ color: '#a9b3c5' }}>Login demo: admin@demo.com / 1234</p><p style={{ color: '#8fa3c7' }}><a href="/comecar" style={{ color: '#7dd3fc' }}>Criar nova empresa</a></p>
        </div>
        <form onSubmit={submit} style={card}>
          <div style={{ display: 'grid', gap: 14 }}>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' }} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' }} />
            <button disabled={loading} style={{ border: 'none', borderRadius: 12, padding: '14px 18px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' }}>{loading ? 'Entrando...' : 'Entrar'}</button>
            {error ? <div style={{ color: '#ff8f5a' }}>{error}</div> : null}
          </div>
        </form>
      </div>
    </main>
  );
}
