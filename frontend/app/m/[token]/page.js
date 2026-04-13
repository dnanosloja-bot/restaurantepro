import MenuClient from './MenuClient';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function getMenu(token) {
  try {
    const res = await fetch(`${API_URL}/api/public/menu/${token}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function MenuPage({ params }) {
  const data = await getMenu(params.token);

  if (!data) {
    return (
      <main style={{ padding: 32 }}>
        <h1>Mesa não encontrada</h1>
        <p>Verifique se o backend está rodando e se o token da mesa existe.</p>
      </main>
    );
  }

  return <MenuClient token={params.token} initialData={data} />;
}
