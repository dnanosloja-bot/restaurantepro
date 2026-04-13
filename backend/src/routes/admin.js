import { Router } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { activeOrderStatuses, getStatusLabel, getTableStatus, serializeOrder } from '../lib/serializers.js';

const router = Router();

const sectorLabels = { COZINHA: 'Cozinha', CHAPA: 'Chapa', BAR: 'Bar', COPA: 'Copa', SOBREMESAS: 'Sobremesas' };

async function getCompanyBySlugOr404(slug, res) {
  const company = await prisma.company.findUnique({ where: { slug } });
  if (!company) {
    res.status(404).json({ error: 'Empresa não encontrada.' });
    return null;
  }
  return company;
}

function sanitizeHex(value, fallback) {
  if (!value) return fallback;
  const normalized = String(value).trim();
  return /^#([0-9a-fA-F]{6})$/.test(normalized) ? normalized : fallback;
}

async function createAuditLog({ companyId = null, userId = null, action, entityType, entityId = null, description = null, metadata = null }) {
  try {
    await prisma.auditLog.create({ data: { companyId, userId, action, entityType, entityId, description, metadata } });
  } catch {}
}

function statusMeta(status) {
  const map = { TESTE: 'Teste', ACTIVE: 'Ativa', ATIVA: 'Ativa', OVERDUE: 'Vencida', VENCIDA: 'Vencida', BLOQUEADA: 'Bloqueada', SUSPENDED: 'Suspensa', CANCELED: 'Cancelada', EXCLUIDA: 'Excluída', TRIAL: 'Teste' };
  return map[String(status || '').toUpperCase()] || status || 'Sem status';
}

function addDays(days = 30) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function serializeMasterCompany(company) {
  const subscription = company.subscriptions?.[0] || null;
  const activeTables = company.tables?.filter((item) => item.active).length || 0;
  const activeUsers = company.users?.filter((item) => item.active).length || 0;
  return {
    id: company.id,
    name: company.name,
    slug: company.slug,
    phone: company.phone,
    billingEmail: company.billingEmail,
    subdomain: company.subdomain,
    status: company.status,
    statusLabel: statusMeta(company.status),
    isBlocked: company.isBlocked,
    blockedReason: company.blockedReason,
    createdAt: company.createdAt,
    lastAccessAt: company.lastAccessAt,
    maxTables: company.maxTables || 0,
    tables: activeTables,
    users: activeUsers,
    subscription: subscription ? {
      id: subscription.id,
      planName: subscription.planName,
      monthlyFee: Number(subscription.monthlyFee || 0),
      status: subscription.status,
      dueDate: subscription.dueDate,
      billingType: subscription.billingType,
    } : null,
  };
}

router.post('/seed-demo', async (_req, res) => {
  let company = await prisma.company.findUnique({ where: { slug: 'demo-burger' } });
  if (!company) {
    company = await prisma.company.create({
      data: {
        name: 'Demo Burger House',
        slug: 'demo-burger',
        phone: '(35) 99999-9999',
        billingEmail: 'financeiro@demo.com',
        document: '12345678000199',
        subdomain: 'demo-burger',
        primaryColor: '#2d6cdf',
        accentColor: '#111827',
        categories: {
          create: [
            { name: 'Hambúrgueres', sortOrder: 1, sector: 'CHAPA' },
            { name: 'Bebidas', sortOrder: 2, sector: 'BAR' },
            { name: 'Porções', sortOrder: 3, sector: 'COZINHA' },
          ],
        },
      },
      include: { categories: true },
    });

    await prisma.table.createMany({
      data: Array.from({ length: 10 }).map((_, i) => ({
        number: i + 1,
        name: `Mesa ${i + 1}`,
        qrToken: `demo-mesa-${i + 1}`,
        companyId: company.id,
      })),
    });

    const categories = await prisma.category.findMany({ where: { companyId: company.id } });
    const burger = categories.find((c) => c.name === 'Hambúrgueres');
    const drinks = categories.find((c) => c.name === 'Bebidas');
    const sides = categories.find((c) => c.name === 'Porções');

    await prisma.product.createMany({
      data: [
        { companyId: company.id, categoryId: burger.id, name: 'Smash Clássico', description: 'Pão, carne, queijo e molho especial.', price: 28.9, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%238b1e1e%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ESmash%20Cl%C3%A1ssico%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: burger.id, name: 'Bacon House', description: 'Hambúrguer com bacon crocante e cheddar.', price: 34.9, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%235b2a1b%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3EBacon%20House%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: drinks.id, name: 'Refrigerante Lata', description: '350ml', price: 6.5, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%230f766e%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ERefrigerante%20Lata%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: drinks.id, name: 'Suco Natural', description: 'Copo 400ml', price: 9.9, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23ea580c%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ESuco%20Natural%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: sides.id, name: 'Batata Frita', description: 'Porção média', price: 18.0, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23b45309%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3EBatata%20Frita%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" }
      ]
    });
  }

  const existingSubscription = await prisma.subscription.findFirst({ where: { companyId: company.id } });
  if (!existingSubscription) {
    await prisma.subscription.create({
      data: {
        companyId: company.id,
        planName: 'Premium',
        monthlyFee: 249.9,
        status: 'ACTIVE',
        dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 15),
      },
    });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: 'admin@demo.com' } });
  if (!existingUser) {
    await prisma.user.create({
      data: {
        companyId: company.id,
        name: 'Administrador Demo',
        email: 'admin@demo.com',
        password: '1234',
        role: 'ADMIN',
      },
    });
  }

  res.json({ ok: true, message: 'Base demo pronta.', login: { email: 'admin@demo.com', password: '1234' } });
});

router.use(requireAuth);

router.get('/tables/:companySlug', async (req, res) => {
  const company = await getCompanyBySlugOr404(req.params.companySlug, res);
  if (!company) return;

  const tables = await prisma.table.findMany({
    where: { companyId: company.id },
    orderBy: { number: 'asc' },
    include: {
      billRequest: true,
      orders: {
        where: { status: { in: activeOrderStatuses } },
        include: { items: { include: { product: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  const payload = tables.map((table) => {
    const total = table.orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const itemsCount = table.orders.reduce((sum, order) => sum + order.items.reduce((acc, item) => acc + item.quantity, 0), 0);
    return {
      id: table.id,
      number: table.number,
      name: table.name,
      qrToken: table.qrToken,
      status: getTableStatus(table),
      total,
      itemsCount,
      activeOrders: table.orders.length,
      billRequest: table.billRequest,
      orders: table.orders.map(serializeOrder),
    };
  });

  res.json({ company, tables: payload });
});

router.get('/table-qrcode/:token', async (req, res) => {
  const schema = z.object({ baseUrl: z.string().url().optional() });
  const parsed = schema.safeParse(req.query);
  const baseUrl = parsed.success && parsed.data.baseUrl ? parsed.data.baseUrl : 'http://localhost:3000';
  const url = `${baseUrl}/m/${req.params.token}`;
  const image = await QRCode.toDataURL(url);
  res.json({ token: req.params.token, url, image });
});

router.use(requireAuth);

router.get('/dashboard/:companySlug', async (req, res) => {
  const company = await getCompanyBySlugOr404(req.params.companySlug, res);
  if (!company) return;

  const [tables, activeOrders, pendingBills, products, revenueOrders] = await Promise.all([
    prisma.table.count({ where: { companyId: company.id, active: true } }),
    prisma.order.findMany({ where: { companyId: company.id, status: { in: activeOrderStatuses } } }),
    prisma.billRequest.count({ where: { table: { companyId: company.id }, status: 'REQUESTED' } }),
    prisma.product.count({ where: { companyId: company.id, active: true } }),
    prisma.order.findMany({ where: { companyId: company.id, status: { in: ['DELIVERED', 'CLOSED'] } } }),
  ]);

  const openOrders = activeOrders.length;
  const revenueToday = revenueOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  res.json({ company, metrics: { tables, openOrders, pendingBills, products, revenueToday } });
});

router.get('/kitchen/:companySlug', async (req, res) => {
  const company = await getCompanyBySlugOr404(req.params.companySlug, res);
  if (!company) return;
  const sectorFilter = String(req.query.sector || '').trim().toUpperCase();

  const orders = await prisma.order.findMany({
    where: { companyId: company.id, status: { in: ['OPEN', 'PREPARING', 'READY'] } },
    include: { table: true, items: { include: { product: { include: { category: true } } } } },
    orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
  });

  const decorated = orders.map((order) => {
    const grouped = {};
    for (const item of order.items) {
      const sector = item.product?.category?.sector || 'COZINHA';
      if (!grouped[sector]) grouped[sector] = [];
      grouped[sector].push(item);
    }
    const sectors = Object.keys(grouped);
    return {
      ...serializeOrder(order),
      itemsBySector: grouped,
      sectors,
      statusLabel: getStatusLabel(order.status),
      minutesWaiting: Math.max(0, Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000)),
    };
  }).filter((order) => !sectorFilter || order.sectors.includes(sectorFilter));

  res.json({
    company,
    sectors: Object.entries(sectorLabels).map(([key, label]) => ({ key, label })),
    activeSector: sectorFilter || null,
    orders: decorated,
  });
});

router.patch('/orders/:orderId/status', async (req, res) => {
  const schema = z.object({ status: z.enum(['OPEN', 'PREPARING', 'READY', 'DELIVERED', 'CANCELED']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Status inválido.' });

  const order = await prisma.order.update({
    where: { id: req.params.orderId },
    data: { status: parsed.data.status },
    include: { items: { include: { product: true } }, table: true },
  });

  res.json({ ok: true, order: serializeOrder(order) });
});

router.get('/cashier/:companySlug', async (req, res) => {
  const company = await getCompanyBySlugOr404(req.params.companySlug, res);
  if (!company) return;

  const tables = await prisma.table.findMany({
    where: { companyId: company.id },
    orderBy: { number: 'asc' },
    include: {
      billRequest: true,
      orders: {
        where: { status: { in: activeOrderStatuses } },
        include: { items: { include: { product: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  const queue = tables
    .map((table) => {
      const subtotal = table.orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
      const serviceFee = Number((subtotal * 0.1).toFixed(2));
      const grandTotal = subtotal + serviceFee;
      return {
        tableId: table.id,
        tableName: table.name,
        qrToken: table.qrToken,
        requested: table.billRequest?.status === 'REQUESTED',
        subtotal,
        serviceFee,
        grandTotal,
        orders: table.orders.map(serializeOrder),
      };
    })
    .filter((item) => item.orders.length > 0)
    .sort((a, b) => Number(b.requested) - Number(a.requested) || b.grandTotal - a.grandTotal);

  res.json({ company, queue });
});

router.get('/cashier-history/:companySlug', async (req, res) => {
  const company = await getCompanyBySlugOr404(req.params.companySlug, res);
  if (!company) return;

  const startDate = req.query.startDate ? new Date(String(req.query.startDate)) : null;
  const endDate = req.query.endDate ? new Date(String(req.query.endDate)) : null;
  const operatorId = req.query.operatorId ? String(req.query.operatorId) : null;

  const where = { companyId: company.id };
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate && !Number.isNaN(startDate.getTime())) where.createdAt.gte = startDate;
    if (endDate && !Number.isNaN(endDate.getTime())) where.createdAt.lte = new Date(endDate.getTime() + 1000 * 60 * 60 * 24 - 1);
  }
  if (operatorId) where.closedByUserId = operatorId;

  const history = await prisma.cashClosure.findMany({
    where,
    include: { table: true, closedBy: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const summary = history.reduce((acc, item) => {
    acc.totalPaid += Number(item.totalPaid || 0);
    acc.serviceFee += Number(item.serviceFee || 0);
    acc.count += 1;
    return acc;
  }, { totalPaid: 0, serviceFee: 0, count: 0 });

  res.json({ company, history, summary });
});

router.post('/cashier/close-table/:tableId', async (req, res) => {
  const schema = z.object({
    paymentMethod: z.string().trim().max(40).optional().default('PIX'),
    includeServiceFee: z.boolean().optional().default(true),
    receivedAmount: z.coerce.number().nonnegative().optional(),
  });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });

  const table = await prisma.table.findUnique({ where: { id: req.params.tableId } });
  if (!table) return res.status(404).json({ error: 'Mesa não encontrada.' });

  const result = await prisma.$transaction(async (tx) => {
    const orders = await tx.order.findMany({ where: { tableId: table.id, status: { in: activeOrderStatuses } }, include: { items: { include: { product: true } } } });
    const subtotal = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const serviceFee = parsed.data.includeServiceFee ? Number((subtotal * 0.1).toFixed(2)) : 0;
    const totalPaid = Number((subtotal + serviceFee).toFixed(2));
    const receivedAmount = Math.max(Number(parsed.data.receivedAmount ?? totalPaid), totalPaid);
    const changeAmount = Number((receivedAmount - totalPaid).toFixed(2));
    const closedCount = await tx.order.updateMany({ where: { tableId: table.id, status: { in: activeOrderStatuses } }, data: { status: 'CLOSED' } });
    await tx.billRequest.upsert({ where: { tableId: table.id }, update: { status: 'FINISHED' }, create: { tableId: table.id, status: 'FINISHED' } });
    const consumedItemsMap = new Map();
    for (const order of orders) {
      for (const item of order.items) {
        const key = item.productId;
        const current = consumedItemsMap.get(key) || { name: item.product?.name || 'Item', quantity: 0, totalPrice: 0 };
        current.quantity += item.quantity;
        current.totalPrice += Number(item.totalPrice || 0);
        consumedItemsMap.set(key, current);
      }
    }
    await tx.cashClosure.create({
      data: {
        companyId: table.companyId,
        tableId: table.id,
        closedByUserId: req.auth.userId,
        paymentMethod: parsed.data.paymentMethod,
        subtotal,
        serviceFee,
        totalPaid,
        receivedAmount,
        changeAmount,
      },
    });
    const company = await tx.company.findUnique({ where: { id: table.companyId } });
    return { tableId: table.id, tableName: table.name, paymentMethod: parsed.data.paymentMethod, ordersClosed: closedCount.count, subtotal, serviceFee, totalPaid, receivedAmount, changeAmount, companyName: company?.name || 'RestaurantePro', companyLogo: company?.logoUrl || null, consumedItems: Array.from(consumedItemsMap.values()) };
  });

  res.json({ ok: true, receipt: result });
});

router.get('/orders/:orderId/print-ticket', async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.orderId, companyId: req.auth.companyId },
    include: { table: true, items: { include: { product: { include: { category: true } } } }, company: true },
  });
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado.' });
  const grouped = {};
  for (const item of order.items) {
    const sector = item.product?.category?.sector || 'COZINHA';
    if (!grouped[sector]) grouped[sector] = [];
    grouped[sector].push(item);
  }
  res.json({
    company: order.company,
    order: serializeOrder(order),
    print: {
      orderCode: order.id.slice(-6).toUpperCase(),
      tableName: order.table.name,
      createdAt: order.createdAt,
      sectors: Object.entries(grouped).map(([sector, items]) => ({
        key: sector,
        label: sectorLabels[sector] || sector,
        items: items.map((item) => ({ quantity: item.quantity, name: item.product.name, notes: item.notes || '' })),
      })),
    },
  });
});

router.get('/menu-management', async (req, res) => {
  const companyId = req.auth.companyId;
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ where: { companyId }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    prisma.product.findMany({ where: { companyId }, include: { category: true }, orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }] }),
  ]);
  res.json({ categories, products });
});

router.post('/categories', requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
  const schema = z.object({ name: z.string().trim().min(2).max(80), sector: z.string().trim().max(40).optional().default('COZINHA') });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Categoria inválida.' });
  const count = await prisma.category.count({ where: { companyId: req.auth.companyId } });
  const category = await prisma.category.create({ data: { companyId: req.auth.companyId, name: parsed.data.name, sector: parsed.data.sector || 'COZINHA', sortOrder: count + 1 } });
  res.status(201).json({ ok: true, category });
});

router.post('/products', requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
  const schema = z.object({
    categoryId: z.string(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(300).optional().or(z.literal('')),
    price: z.coerce.number().positive(),
    imageUrl: z.string().trim().max(150000).optional().or(z.literal('')),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Produto inválido.', details: parsed.error.flatten() });
  const category = await prisma.category.findFirst({ where: { id: parsed.data.categoryId, companyId: req.auth.companyId } });
  if (!category) return res.status(404).json({ error: 'Categoria não encontrada.' });
  const product = await prisma.product.create({
    data: {
      companyId: req.auth.companyId,
      categoryId: category.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      price: parsed.data.price,
      imageUrl: parsed.data.imageUrl || null,
    },
    include: { category: true },
  });
  res.status(201).json({ ok: true, product });
});

router.patch('/products/:productId', requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
  const schema = z.object({
    categoryId: z.string(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(300).optional().or(z.literal('')),
    price: z.coerce.number().positive(),
    imageUrl: z.string().trim().max(150000).optional().or(z.literal('')),
    active: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.', details: parsed.error.flatten() });

  const existing = await prisma.product.findFirst({ where: { id: req.params.productId, companyId: req.auth.companyId } });
  if (!existing) return res.status(404).json({ error: 'Produto não encontrado.' });
  const category = await prisma.category.findFirst({ where: { id: parsed.data.categoryId, companyId: req.auth.companyId } });
  if (!category) return res.status(404).json({ error: 'Categoria não encontrada.' });

  const product = await prisma.product.update({
    where: { id: existing.id },
    data: {
      categoryId: category.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      price: parsed.data.price,
      imageUrl: parsed.data.imageUrl || null,
      active: parsed.data.active ?? true,
    },
    include: { category: true },
  });
  res.json({ ok: true, product });
});

router.delete('/products/:productId', requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
  const existing = await prisma.product.findFirst({ where: { id: req.params.productId, companyId: req.auth.companyId } });
  if (!existing) return res.status(404).json({ error: 'Produto não encontrado.' });
  await prisma.product.update({ where: { id: existing.id }, data: { active: false } });
  res.json({ ok: true });
});

router.get('/company-settings', async (req, res) => {
  const company = await prisma.company.findUnique({ where: { id: req.auth.companyId } });
  res.json({ company });
});

router.patch('/company-settings', requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(40).optional().or(z.literal('')),
    logoUrl: z.string().trim().max(150000).optional().or(z.literal('')),
    primaryColor: z.string().trim().optional(),
    accentColor: z.string().trim().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Configurações inválidas.' });
  const company = await prisma.company.update({
    where: { id: req.auth.companyId },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      logoUrl: parsed.data.logoUrl || null,
      primaryColor: sanitizeHex(parsed.data.primaryColor, '#2d6cdf'),
      accentColor: sanitizeHex(parsed.data.accentColor, '#111827'),
    },
  });
  res.json({ ok: true, company });
});

router.get('/qrcodes', async (req, res) => {
  const tables = await prisma.table.findMany({ where: { companyId: req.auth.companyId }, orderBy: { number: 'asc' } });
  const baseUrl = req.query.baseUrl || 'http://localhost:3000';
  const items = await Promise.all(tables.map(async (table) => ({
    id: table.id,
    name: table.name,
    number: table.number,
    qrToken: table.qrToken,
    url: `${baseUrl}/m/${table.qrToken}`,
    image: await QRCode.toDataURL(`${baseUrl}/m/${table.qrToken}`),
  })));
  res.json({ tables: items });
});

router.get('/reports', async (req, res) => {
  const companyId = req.auth.companyId;
  const [orders, products, tables, requestedBills] = await Promise.all([
    prisma.order.findMany({ where: { companyId }, include: { items: { include: { product: true } }, table: true }, orderBy: { createdAt: 'desc' } }),
    prisma.product.count({ where: { companyId, active: true } }),
    prisma.table.count({ where: { companyId, active: true } }),
    prisma.billRequest.count({ where: { table: { companyId }, status: 'REQUESTED' } }),
  ]);
  const paidOrders = orders.filter((o) => ['DELIVERED', 'CLOSED'].includes(o.status));
  const grossRevenue = paidOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const avgTicket = paidOrders.length ? grossRevenue / paidOrders.length : 0;
  const productCounter = new Map();
  for (const order of orders) {
    for (const item of order.items) {
      const current = productCounter.get(item.product.name) || { quantity: 0, revenue: 0 };
      current.quantity += item.quantity;
      current.revenue += Number(item.totalPrice || 0);
      productCounter.set(item.product.name, current);
    }
  }
  const topProducts = [...productCounter.entries()].map(([name, values]) => ({ name, ...values })).sort((a, b) => b.quantity - a.quantity).slice(0, 5);

  res.json({
    metrics: { orders: orders.length, tables, products, requestedBills, grossRevenue, avgTicket },
    topProducts,
    recentOrders: orders.slice(0, 10).map((order) => ({ id: order.id, table: order.table.name, status: order.status, total: Number(order.total || 0), createdAt: order.createdAt })),
  });
});

router.get('/users', async (req, res) => {
  const users = await prisma.user.findMany({ where: { companyId: req.auth.companyId }, orderBy: { createdAt: 'asc' } });
  res.json({ users: users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active })) });
});

router.post('/users', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(4).max(40),
    role: z.enum(['ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'WAITER']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Usuário inválido.' });
  try {
    const user = await prisma.user.create({ data: { ...parsed.data, email: parsed.data.email.toLowerCase(), companyId: req.auth.companyId } });
    res.status(201).json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active } });
  } catch {
    res.status(400).json({ error: 'Não foi possível criar o usuário. Verifique se o e-mail já existe.' });
  }
});

router.patch('/users/:userId', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({
    role: z.enum(['ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'WAITER']).optional(),
    active: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });
  const existing = await prisma.user.findFirst({ where: { id: req.params.userId, companyId: req.auth.companyId } });
  if (!existing) return res.status(404).json({ error: 'Usuário não encontrado.' });
  const user = await prisma.user.update({ where: { id: existing.id }, data: parsed.data });
  res.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active } });
});


router.get('/master/overview', requireRole(['ADMIN']), async (req, res) => {
  const [companies, subscriptions, closures] = await Promise.all([
    prisma.company.findMany({
      where: { isDeleted: false },
      include: {
        subscriptions: { orderBy: { createdAt: 'desc' }, take: 1 },
        users: true,
        tables: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.subscription.findMany(),
    prisma.cashClosure.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }),
  ]);

  const monthlyRevenue = subscriptions.filter((item) => ['ACTIVE', 'TRIAL'].includes(item.status)).reduce((sum, item) => sum + Number(item.monthlyFee || 0), 0);
  const operationalRevenue = closures.reduce((sum, item) => sum + Number(item.totalPaid || 0), 0);

  res.json({
    metrics: {
      companies: companies.length,
      activeCompanies: companies.filter((item) => ['ACTIVE', 'ATIVA'].includes(item.status) && !item.isBlocked).length,
      trialCompanies: companies.filter((item) => ['TRIAL', 'TESTE'].includes(item.status)).length,
      blockedCompanies: companies.filter((item) => item.isBlocked || item.status === 'BLOQUEADA').length,
      overdueCompanies: companies.filter((item) => ['OVERDUE', 'VENCIDA'].includes(item.status)).length,
      activeSubscriptions: subscriptions.filter((item) => item.status === 'ACTIVE').length,
      overdueSubscriptions: subscriptions.filter((item) => item.status === 'OVERDUE').length,
      monthlyRevenue,
      operationalRevenue,
    },
    companies: companies.map(serializeMasterCompany),
  });
});

router.get('/master/companies', requireRole(['ADMIN']), async (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const plan = String(req.query.plan || '').trim();

  const companies = await prisma.company.findMany({
    where: {
      isDeleted: false,
      ...(status ? { status } : {}),
      ...(search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { billingEmail: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { subdomain: { contains: search, mode: 'insensitive' } },
        ],
      } : {}),
    },
    include: {
      subscriptions: { orderBy: { createdAt: 'desc' }, take: 1 },
      users: true,
      tables: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 300,
  });

  const filtered = companies.filter((company) => !plan || company.subscriptions?.[0]?.planName === plan);
  res.json({ companies: filtered.map(serializeMasterCompany) });
});

router.get('/master/companies/:companyId', requireRole(['ADMIN']), async (req, res) => {
  const company = await prisma.company.findUnique({
    where: { id: req.params.companyId },
    include: {
      subscriptions: { orderBy: { createdAt: 'desc' }, take: 8 },
      users: { orderBy: { createdAt: 'asc' } },
      tables: { orderBy: { number: 'asc' } },
      cashClosures: { orderBy: { createdAt: 'desc' }, take: 20, include: { closedBy: true, table: true } },
      orders: { orderBy: { createdAt: 'desc' }, take: 100, include: { items: true } },
      auditLogs: { orderBy: { createdAt: 'desc' }, take: 40 },
    },
  });
  if (!company || company.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });

  const latestSubscription = company.subscriptions?.[0] || null;
  const ordersThisMonth = company.orders.filter((order) => {
    const createdAt = new Date(order.createdAt);
    const now = new Date();
    return createdAt.getMonth() === now.getMonth() && createdAt.getFullYear() === now.getFullYear();
  });
  const revenueMonth = ordersThisMonth.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const ticketAverage = ordersThisMonth.length ? revenueMonth / ordersThisMonth.length : 0;

  res.json({
    company: {
      ...serializeMasterCompany(company),
      document: company.document,
      address: company.address,
      city: company.city,
      state: company.state,
      zipCode: company.zipCode,
      logoUrl: company.logoUrl,
      primaryColor: company.primaryColor,
      accentColor: company.accentColor,
      trialEndsAt: company.trialEndsAt,
      createdAt: company.createdAt,
    },
    subscriptionHistory: company.subscriptions.map((item) => ({
      id: item.id,
      planName: item.planName,
      monthlyFee: Number(item.monthlyFee || 0),
      status: item.status,
      dueDate: item.dueDate,
      billingType: item.billingType,
      checkoutUrl: item.checkoutUrl,
      createdAt: item.createdAt,
    })),
    users: company.users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active, lastAccessAt: user.lastAccessAt, createdAt: user.createdAt })),
    tables: company.tables.map((table) => ({ id: table.id, number: table.number, name: table.name, qrToken: table.qrToken, active: table.active })),
    finance: {
      latestSubscription: latestSubscription ? { ...latestSubscription, monthlyFee: Number(latestSubscription.monthlyFee || 0) } : null,
      closures: company.cashClosures.map((item) => ({ id: item.id, totalPaid: Number(item.totalPaid || 0), paymentMethod: item.paymentMethod, createdAt: item.createdAt, closedBy: item.closedBy?.name || null, table: item.table?.name || null })),
    },
    usage: {
      ordersThisMonth: ordersThisMonth.length,
      revenueMonth,
      ticketAverage,
      tablesActive: company.tables.filter((item) => item.active).length,
      usersActive: company.users.filter((item) => item.active).length,
    },
    auditLogs: company.auditLogs,
  });
});

router.put('/master/companies/:companyId', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(20).optional().nullable(),
    billingEmail: z.string().email().optional().nullable(),
    document: z.string().trim().max(18).optional().nullable(),
    subdomain: z.string().trim().min(2).max(80).optional().nullable(),
    status: z.string().trim().min(2).max(30).optional(),
    maxTables: z.coerce.number().int().min(1).max(500).optional(),
    logoUrl: z.string().trim().optional().nullable(),
    primaryColor: z.string().trim().optional().nullable(),
    accentColor: z.string().trim().optional().nullable(),
    address: z.string().trim().max(160).optional().nullable(),
    city: z.string().trim().max(80).optional().nullable(),
    state: z.string().trim().max(40).optional().nullable(),
    zipCode: z.string().trim().max(20).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });

  const existing = await prisma.company.findUnique({ where: { id: req.params.companyId } });
  if (!existing || existing.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });

  const updated = await prisma.company.update({
    where: { id: existing.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone ?? null,
      billingEmail: parsed.data.billingEmail ?? null,
      document: parsed.data.document ?? null,
      subdomain: parsed.data.subdomain || existing.subdomain,
      status: parsed.data.status || existing.status,
      maxTables: typeof parsed.data.maxTables === 'number' ? parsed.data.maxTables : existing.maxTables,
      logoUrl: parsed.data.logoUrl ?? existing.logoUrl,
      primaryColor: sanitizeHex(parsed.data.primaryColor, existing.primaryColor),
      accentColor: sanitizeHex(parsed.data.accentColor, existing.accentColor),
      address: parsed.data.address ?? null,
      city: parsed.data.city ?? null,
      state: parsed.data.state ?? null,
      zipCode: parsed.data.zipCode ?? null,
    },
  });

  await createAuditLog({ companyId: updated.id, userId: req.auth.userId, action: 'COMPANY_UPDATED', entityType: 'company', entityId: updated.id, description: `Empresa ${updated.name} editada pelo master.` });
  res.json({ ok: true, company: updated });
});

router.post('/master/companies/:companyId/block', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({ reason: z.string().trim().max(180).optional().default('Bloqueio manual pelo master.') });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });
  const existing = await prisma.company.findUnique({ where: { id: req.params.companyId } });
  if (!existing || existing.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });

  const company = await prisma.company.update({
    where: { id: existing.id },
    data: { isBlocked: true, blockedAt: new Date(), blockedReason: parsed.data.reason, status: 'BLOQUEADA' },
  });
  await createAuditLog({ companyId: company.id, userId: req.auth.userId, action: 'COMPANY_BLOCKED', entityType: 'company', entityId: company.id, description: parsed.data.reason });
  res.json({ ok: true, company });
});

router.post('/master/companies/:companyId/unblock', requireRole(['ADMIN']), async (req, res) => {
  const existing = await prisma.company.findUnique({ where: { id: req.params.companyId } });
  if (!existing || existing.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });

  const latestSubscription = await prisma.subscription.findFirst({ where: { companyId: existing.id }, orderBy: { createdAt: 'desc' } });
  const status = latestSubscription?.status === 'OVERDUE' ? 'VENCIDA' : 'ACTIVE';

  const company = await prisma.company.update({
    where: { id: existing.id },
    data: { isBlocked: false, blockedAt: null, blockedReason: null, status },
  });
  await createAuditLog({ companyId: company.id, userId: req.auth.userId, action: 'COMPANY_UNBLOCKED', entityType: 'company', entityId: company.id, description: `Empresa ${company.name} desbloqueada.` });
  res.json({ ok: true, company });
});

router.post('/master/companies/:companyId/delete', requireRole(['ADMIN']), async (req, res) => {
  const existing = await prisma.company.findUnique({ where: { id: req.params.companyId } });
  if (!existing || existing.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });

  const company = await prisma.company.update({
    where: { id: existing.id },
    data: { isDeleted: true, deletedAt: new Date(), status: 'EXCLUIDA', isBlocked: true, blockedReason: 'Empresa excluída logicamente pelo master.' },
  });
  await createAuditLog({ companyId: company.id, userId: req.auth.userId, action: 'COMPANY_DELETED', entityType: 'company', entityId: company.id, description: `Empresa ${company.name} removida da listagem principal.` });
  res.json({ ok: true, company });
});

router.post('/master/companies/:companyId/change-plan', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({ planName: z.string().trim().min(2).max(40), monthlyFee: z.coerce.number().positive() });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });

  const existing = await prisma.company.findUnique({ where: { id: req.params.companyId } });
  if (!existing || existing.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });
  const subscription = await prisma.subscription.findFirst({ where: { companyId: existing.id }, orderBy: { createdAt: 'desc' } });
  if (!subscription) return res.status(404).json({ error: 'Assinatura não encontrada.' });

  const updated = await prisma.subscription.update({ where: { id: subscription.id }, data: { planName: parsed.data.planName, monthlyFee: parsed.data.monthlyFee } });
  await createAuditLog({ companyId: existing.id, userId: req.auth.userId, action: 'PLAN_CHANGED', entityType: 'subscription', entityId: updated.id, description: `Plano alterado para ${updated.planName}.` });
  res.json({ ok: true, subscription: updated });
});

router.post('/master/companies/:companyId/renew', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({ days: z.coerce.number().int().min(1).max(365).optional().default(30) });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });

  const existing = await prisma.company.findUnique({ where: { id: req.params.companyId } });
  if (!existing || existing.isDeleted) return res.status(404).json({ error: 'Empresa não encontrada.' });
  const subscription = await prisma.subscription.findFirst({ where: { companyId: existing.id }, orderBy: { createdAt: 'desc' } });
  if (!subscription) return res.status(404).json({ error: 'Assinatura não encontrada.' });

  const dueDate = addDays(parsed.data.days);
  const updatedSubscription = await prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'ACTIVE', dueDate } });
  const company = await prisma.company.update({ where: { id: existing.id }, data: { status: 'ACTIVE', isBlocked: false, blockedAt: null, blockedReason: null } });
  await createAuditLog({ companyId: existing.id, userId: req.auth.userId, action: 'SUBSCRIPTION_RENEWED', entityType: 'subscription', entityId: updatedSubscription.id, description: `Assinatura renovada por ${parsed.data.days} dias.` });
  res.json({ ok: true, subscription: updatedSubscription, company });
});

router.get('/master/subscriptions', requireRole(['ADMIN']), async (req, res) => {
  const items = await prisma.subscription.findMany({ include: { company: true }, orderBy: [{ dueDate: 'asc' }] });
  res.json({
    subscriptions: items.map((item) => ({
      id: item.id,
      companyId: item.companyId,
      companyName: item.company?.name,
      planName: item.planName,
      monthlyFee: Number(item.monthlyFee || 0),
      status: item.status,
      dueDate: item.dueDate,
      billingType: item.billingType,
    })),
  });
});

router.get('/master/audit-logs', requireRole(['ADMIN']), async (req, res) => {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  res.json({ logs });
});

router.patch('/master/subscriptions/:subscriptionId', requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({
    status: z.string().trim().optional(),
    planName: z.string().trim().min(2).max(40).optional(),
    monthlyFee: z.coerce.number().positive().optional(),
    dueDate: z.string().datetime().optional(),
  });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });
  const existing = await prisma.subscription.findUnique({ where: { id: req.params.subscriptionId } });
  if (!existing) return res.status(404).json({ error: 'Assinatura não encontrada.' });
  const updated = await prisma.subscription.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status || undefined,
      planName: parsed.data.planName || undefined,
      monthlyFee: typeof parsed.data.monthlyFee === 'number' ? parsed.data.monthlyFee : undefined,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined,
    },
  });
  await createAuditLog({ companyId: existing.companyId, userId: req.auth.userId, action: 'SUBSCRIPTION_UPDATED', entityType: 'subscription', entityId: updated.id, description: 'Assinatura atualizada pelo master.' });
  res.json({ ok: true, subscription: updated });
});

export default router;
