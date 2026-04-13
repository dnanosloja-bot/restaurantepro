const ASAAS_BASE_URL = process.env.ASAAS_API_BASE_URL || 'https://api-sandbox.asaas.com';

function getApiKey() {
  return process.env.ASAAS_API_KEY || '';
}

export function getAsaasConfig() {
  return {
    enabled: Boolean(getApiKey()),
    baseUrl: ASAAS_BASE_URL,
    webhookToken: process.env.ASAAS_WEBHOOK_TOKEN || '',
  };
}

async function asaasFetch(path, options = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('ASAAS_API_KEY não configurada.');
  }

  const res = await fetch(`${ASAAS_BASE_URL}${path}`, {
    ...options,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      access_token: apiKey,
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.errors?.[0]?.description || json?.message || 'Erro ao comunicar com Asaas.';
    throw new Error(message);
  }
  return json;
}

export async function createAsaasCustomer({ name, email, cpfCnpj, mobilePhone }) {
  return asaasFetch('/v3/customers', {
    method: 'POST',
    body: JSON.stringify({ name, email, cpfCnpj, mobilePhone }),
  });
}

export async function createAsaasSubscription({ customer, billingType = 'PIX', value, nextDueDate, cycle = 'MONTHLY', description, externalReference }) {
  return asaasFetch('/v3/subscriptions', {
    method: 'POST',
    body: JSON.stringify({
      customer,
      billingType,
      value,
      nextDueDate,
      cycle,
      description,
      externalReference,
    }),
  });
}

export async function createAsaasWebhook({ name, url, email, events, authToken }) {
  return asaasFetch('/v3/webhooks', {
    method: 'POST',
    body: JSON.stringify({
      name,
      url,
      email,
      enabled: true,
      interrupted: false,
      sendType: 'SEQUENTIALLY',
      events,
      authToken,
    }),
  });
}
