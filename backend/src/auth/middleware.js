import { prisma } from '../prisma.js';
import { verifyToken } from './token.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload?.userId) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { company: true },
  });

  if (!user || !user.active) {
    return res.status(401).json({ error: 'Usuário inválido.' });
  }

  if (user.company?.isDeleted || user.company?.status === 'EXCLUIDA') {
    return res.status(403).json({ error: 'Empresa removida.' });
  }

  if (user.company?.isBlocked || user.company?.status === 'BLOQUEADA') {
    return res.status(403).json({ error: user.company?.blockedReason || 'Empresa bloqueada.' });
  }

  if (user.company?.status === 'VENCIDA') {
    return res.status(403).json({ error: 'Assinatura vencida.' });
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastAccessAt: new Date() } }).catch(() => {});
  await prisma.company.update({ where: { id: user.companyId }, data: { lastAccessAt: new Date() } }).catch(() => {});

  req.auth = {
    userId: user.id,
    role: user.role,
    companyId: user.companyId,
    companySlug: user.company.slug,
    user,
  };
  next();
}

export function requireRole(roles = []) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ error: 'Não autorizado.' });
    if (!roles.length || roles.includes(req.auth.role)) return next();
    return res.status(403).json({ error: 'Sem permissão.' });
  };
}
