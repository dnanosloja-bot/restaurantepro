export const activeOrderStatuses = ['OPEN', 'PREPARING', 'READY', 'DELIVERED'];

export function serializeOrder(order) {
  return {
    ...order,
    subtotal: Number(order.subtotal || 0),
    serviceFee: Number(order.serviceFee || 0),
    total: Number(order.total || 0),
    items: (order.items || []).map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice || 0),
      totalPrice: Number(item.totalPrice || 0),
      product: item.product,
    })),
  };
}

export function getTableStatus(table) {
  const activeOrders = table.orders || [];
  const billRequested = table.billRequest?.status === 'REQUESTED';
  const hasReady = activeOrders.some((order) => order.status === 'READY');
  const hasPreparing = activeOrders.some((order) => order.status === 'PREPARING' || order.status === 'OPEN');
  const delivered = activeOrders.some((order) => order.status === 'DELIVERED');

  if (billRequested) return 'FECHAR_CONTA';
  if (hasReady) return 'PRONTO';
  if (hasPreparing) return 'EM_PREPARO';
  if (delivered) return 'EM_CONSUMO';
  return 'LIVRE';
}

export function getStatusLabel(status) {
  return {
    OPEN: 'Novo',
    PREPARING: 'Em preparo',
    READY: 'Pronto',
    DELIVERED: 'Entregue',
    CLOSED: 'Fechado',
    CANCELED: 'Cancelado',
  }[status] || status;
}
