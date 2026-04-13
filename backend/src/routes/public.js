import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { activeOrderStatuses, serializeOrder } from '../lib/serializers.js';

const router = Router();

async function getTableWithCompanyByToken(token) {
  return prisma.table.findUnique({
    where: { qrToken: token },
    include: { company: true, billRequest: true },
  });
}

function ensureCompanyOperational(company, res) {
  if (company?.isDeleted || company?.status === 'EXCLUIDA') {
    res.status(403).json({ error: 'Empresa removida.' });
    return false;
  }
  if (company?.isBlocked || company?.status === 'BLOQUEADA') {
    res.status(403).json({ error: company?.blockedReason || 'Empresa bloqueada temporariamente.' });
    return false;
  }
  if (company?.status === 'VENCIDA') {
    res.status(403).json({ error: 'Assinatura vencida.' });
    return false;
  }
  return true;
}

router.get('/menu/:token', async (req, res) => {
  const { token } = req.params;
  const table = await getTableWithCompanyByToken(token);

  if (!table) return res.status(404).json({ error: 'Mesa não encontrada.' });
  if (!ensureCompanyOperational(table.company, res)) return;

  const categories = await prisma.category.findMany({
    where: { companyId: table.companyId, active: true },
    orderBy: { sortOrder: 'asc' },
    include: { products: { where: { active: true }, orderBy: { name: 'asc' } } },
  });

  const openOrders = await prisma.order.findMany({
    where: { tableId: table.id, status: { in: activeOrderStatuses } },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const total = openOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  res.json({
    company: table.company,
    table,
    categories,
    openOrders: openOrders.map(serializeOrder),
    total,
    billRequest: table.billRequest,
  });
});

router.post('/order/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const schema = z.object({
      customerName: z.string().trim().max(100).optional().or(z.literal('')),
      notes: z.string().trim().max(500).optional().or(z.literal('')),
      items: z.array(z.object({
        productId: z.string(),
        quantity: z.number().int().min(1).max(50),
        notes: z.string().trim().max(250).optional().or(z.literal('')),
      })).min(1),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Pedido inválido.', details: parsed.error.flatten() });

    const table = await prisma.table.findUnique({ where: { qrToken: token }, include: { company: true } });
    if (!table) return res.status(404).json({ error: 'Mesa não encontrada.' });
    if (!ensureCompanyOperational(table.company, res)) return;

    const productIds = [...new Set(parsed.data.items.map((item) => item.productId))];
    const products = await prisma.product.findMany({ where: { companyId: table.companyId, id: { in: productIds }, active: true } });
    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItemsData = parsed.data.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) throw new Error(`Produto ${item.productId} não encontrado.`);
      const unitPrice = Number(product.price);
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;
      return { productId: product.id, quantity: item.quantity, unitPrice, totalPrice, notes: item.notes || null };
    });

    const serviceFee = 0;
    const total = subtotal + serviceFee;

    const order = await prisma.order.create({
      data: {
        companyId: table.companyId,
        tableId: table.id,
        customerName: parsed.data.customerName || null,
        notes: parsed.data.notes || null,
        subtotal,
        serviceFee,
        total,
        items: { create: orderItemsData },
      },
      include: { items: { include: { product: true } } },
    });

    res.status(201).json({ ok: true, order: serializeOrder(order) });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Não foi possível criar o pedido.' });
  }
});

router.post('/bill-request/:token', async (req, res) => {
  const { token } = req.params;
  const table = await prisma.table.findUnique({ where: { qrToken: token }, include: { company: true } });
  if (!table) return res.status(404).json({ error: 'Mesa não encontrada.' });
  if (!ensureCompanyOperational(table.company, res)) return;

  const request = await prisma.billRequest.upsert({
    where: { tableId: table.id },
    update: { status: 'REQUESTED', requestedAt: new Date() },
    create: { tableId: table.id, status: 'REQUESTED', requestedAt: new Date() },
  });

  res.json({ ok: true, request });
});

router.get('/table-total/:token', async (req, res) => {
  const { token } = req.params;
  const table = await prisma.table.findUnique({ where: { qrToken: token }, include: { company: true } });
  if (!table) return res.status(404).json({ error: 'Mesa não encontrada.' });
  if (!ensureCompanyOperational(table.company, res)) return;

  const orders = await prisma.order.findMany({ where: { tableId: table.id, status: { in: activeOrderStatuses } } });
  const total = orders.reduce((sum, order) => sum + Number(order.total), 0);
  res.json({ tableId: table.id, total });
});

export default router;
