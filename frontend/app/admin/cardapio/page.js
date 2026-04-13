'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, getStoredUser } from '../../../lib/auth';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const input = { borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' };
const actionBtn = { border: 'none', borderRadius: 12, padding: '14px 18px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' };
const money = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));

const emptyProduct = { categoryId: '', name: '', description: '', price: '', imageUrl: '' };
const sectors = ['COZINHA', 'CHAPA', 'BAR', 'COPA', 'SOBREMESAS'];

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function CardapioPage() {
  const [data, setData] = useState({ categories: [], products: [] });
  const [categoryName, setCategoryName] = useState('');
  const [categorySector, setCategorySector] = useState('COZINHA');
  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState('');
  const [message, setMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  const canManage = ['ADMIN', 'MANAGER'].includes(currentUser?.role);

  async function load() {
    const json = await apiFetch('/api/admin/menu-management');
    setData(json);
    if (!productForm.categoryId && json.categories?.[0]?.id) {
      setProductForm((current) => ({ ...current, categoryId: json.categories[0].id }));
    }
  }

  useEffect(() => {
    setCurrentUser(getStoredUser());
    load().catch((err) => setMessage(err.message));
  }, []);

  async function createCategory(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify({ name: categoryName, sector: categorySector }) });
      setCategoryName('');
      setCategorySector('COZINHA');
      setMessage('Categoria criada com sucesso.');
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function submitProduct(e) {
    e.preventDefault();
    try {
      const payload = { ...productForm, price: Number(productForm.price) };
      if (editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, { method: 'PATCH', body: JSON.stringify({ ...payload, active: true }) });
        setMessage('Produto atualizado com sucesso.');
      } else {
        await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        setMessage('Produto criado com sucesso.');
      }
      setEditingId('');
      setProductForm((current) => ({ ...emptyProduct, categoryId: data.categories?.[0]?.id || '' }));
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function startEdit(product) {
    setEditingId(product.id);
    setProductForm({
      categoryId: product.categoryId,
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      imageUrl: product.imageUrl || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeProduct(productId) {
    if (!window.confirm('Deseja inativar este produto?')) return;
    try {
      await apiFetch(`/api/admin/products/${productId}`, { method: 'DELETE' });
      setMessage('Produto inativado com sucesso.');
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function onFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const base64 = await toBase64(file);
    setProductForm((current) => ({ ...current, imageUrl: base64 }));
  }

  return (
    <AdminShell title="Cadastro de cardápio" subtitle="Categorias e produtos">
      {message ? <div style={{ ...card, marginBottom: 16 }}>{message}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        {canManage ? (
          <form onSubmit={createCategory} style={card}>
            <h2 style={{ marginTop: 0 }}>Nova categoria</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              <input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Ex.: Sobremesas" style={input} />
              <select value={categorySector} onChange={(e) => setCategorySector(e.target.value)} style={input}>{sectors.map((sector) => <option key={sector} value={sector}>{sector}</option>)}</select>
              <button style={actionBtn}>Criar categoria</button>
            </div>
          </form>
        ) : null}

        <form onSubmit={submitProduct} style={card}>
          <h2 style={{ marginTop: 0 }}>{editingId ? 'Editar produto' : 'Novo produto'}</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            <select value={productForm.categoryId} onChange={(e) => setProductForm((c) => ({ ...c, categoryId: e.target.value }))} style={input}>
              {data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <input value={productForm.name} onChange={(e) => setProductForm((c) => ({ ...c, name: e.target.value }))} placeholder="Nome do produto" style={input} />
            <input value={productForm.description} onChange={(e) => setProductForm((c) => ({ ...c, description: e.target.value }))} placeholder="Descrição" style={input} />
            <input value={productForm.price} onChange={(e) => setProductForm((c) => ({ ...c, price: e.target.value }))} placeholder="Preço" type="number" step="0.01" style={input} />
            <input value={productForm.imageUrl} onChange={(e) => setProductForm((c) => ({ ...c, imageUrl: e.target.value }))} placeholder="URL da imagem ou upload abaixo" style={input} />
            <input type="file" accept="image/*" onChange={onFileChange} style={input} />
            {productForm.imageUrl ? <img src={productForm.imageUrl} alt="Prévia" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 16, border: '1px solid #2a354b' }} /> : null}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button style={actionBtn}>{editingId ? 'Salvar alterações' : 'Cadastrar produto'}</button>
              {editingId ? <button type="button" onClick={() => { setEditingId(''); setProductForm((current) => ({ ...emptyProduct, categoryId: data.categories?.[0]?.id || '' })); }} style={{ ...actionBtn, background: '#334155' }}>Cancelar edição</button> : null}
            </div>
          </div>
        </form>
      </section>

      <section style={{ ...card, marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>Produtos cadastrados</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {data.products.map((product) => (
            <div key={product.id} style={{ display: 'grid', gridTemplateColumns: '88px minmax(0,1fr) auto', gap: 12, alignItems: 'center', background: '#0f131c', border: '1px solid #1a2232', borderRadius: 14, padding: 14 }}>
              <div>{product.imageUrl ? <img src={product.imageUrl} alt={product.name} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12 }} /> : <div style={{ width: 72, height: 72, display: 'grid', placeItems: 'center', borderRadius: 12, background: '#111827', color: '#8fa3c7' }}>Sem foto</div>}</div>
              <div>
                <strong>{product.name}</strong>
                <div style={{ color: '#a9b3c5', marginTop: 4 }}>{product.category?.name} • {product.category?.sector || 'COZINHA'} • {product.description || 'Sem descrição'}</div>
                <div style={{ color: product.active ? '#1fc16b' : '#ff8f5a', marginTop: 6 }}>{product.active ? 'Ativo' : 'Inativo'}</div>
              </div>
              <div style={{ display: 'grid', gap: 8, justifyItems: 'end' }}>
                <strong>{money(product.price)}</strong>
                {canManage ? (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => startEdit(product)} style={{ ...actionBtn, padding: '10px 12px' }}>Editar</button>
                    {product.active ? <button onClick={() => removeProduct(product.id)} style={{ ...actionBtn, background: '#7f1d1d', padding: '10px 12px' }}>Excluir</button> : null}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
