'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, getStoredUser } from '../../../lib/auth';

const roles = ['ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'WAITER'];
const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const input = { borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' };
const actionBtn = { border: 'none', borderRadius: 12, padding: '12px 14px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' };

export default function UsuariosPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'WAITER' });
  const [message, setMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  async function load() {
    const json = await apiFetch('/api/admin/users');
    setUsers(json.users || []);
  }

  useEffect(() => {
    setCurrentUser(getStoredUser());
    load().catch((err) => setMessage(err.message));
  }, []);

  async function createUser(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', email: '', password: '', role: 'WAITER' });
      setMessage('Usuário criado com sucesso.');
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function updateUser(userId, patch) {
    try {
      await apiFetch(`/api/admin/users/${userId}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setMessage('Usuário atualizado.');
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AdminShell title="Usuários e permissões" subtitle="Equipe do estabelecimento">
      {message ? <div style={{ ...card, marginBottom: 16 }}>{message}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: currentUser?.role === 'ADMIN' ? 'minmax(320px, 420px) minmax(0,1fr)' : '1fr', gap: 16 }}>
        {currentUser?.role === 'ADMIN' ? (
          <form onSubmit={createUser} style={card}>
            <h2 style={{ marginTop: 0 }}>Novo usuário</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              <input value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} placeholder="Nome" style={input} />
              <input value={form.email} onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))} placeholder="E-mail" style={input} />
              <input value={form.password} onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))} placeholder="Senha" style={input} />
              <select value={form.role} onChange={(e) => setForm((c) => ({ ...c, role: e.target.value }))} style={input}>{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select>
              <button style={actionBtn}>Cadastrar usuário</button>
            </div>
          </form>
        ) : null}
        <div style={card}>
          <h2 style={{ marginTop: 0 }}>Equipe cadastrada</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {users.map((user) => (
              <div key={user.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 12, background: '#0f131c', border: '1px solid #1a2232', borderRadius: 14, padding: 14 }}>
                <div>
                  <strong>{user.name}</strong>
                  <div style={{ color: '#8fa3c7', marginTop: 4 }}>{user.email}</div>
                  <div style={{ color: user.active ? '#1fc16b' : '#ff8f5a', marginTop: 6 }}>{user.active ? 'Ativo' : 'Inativo'}</div>
                </div>
                <div style={{ display: 'grid', gap: 8, justifyItems: 'end' }}>
                  <select disabled={currentUser?.role !== 'ADMIN'} value={user.role} onChange={(e) => updateUser(user.id, { role: e.target.value })} style={{ ...input, padding: '10px 12px' }}>{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select>
                  {currentUser?.role === 'ADMIN' ? <button onClick={() => updateUser(user.id, { active: !user.active })} style={{ ...actionBtn, background: user.active ? '#7f1d1d' : '#166534' }}>{user.active ? 'Desativar' : 'Ativar'}</button> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
