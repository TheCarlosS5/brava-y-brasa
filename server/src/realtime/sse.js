const clients = new Set();

function getLimits() {
  return {
    maxClients: Number(process.env.SSE_MAX_CLIENTS || 200),
    maxPerUser: Number(process.env.SSE_MAX_PER_USER || 5),
    maxPerIp: Number(process.env.SSE_MAX_PER_IP || 10),
  };
}

function removeClient(client) {
  if (!clients.has(client)) return;
  clients.delete(client);
}

// Single shared heartbeat timer for all connected SSE clients
const heartbeatTimer = setInterval(() => {
  const now = Date.now();
  for (const client of clients) {
    if (
      client.res.writableEnded ||
      client.res.destroyed ||
      (client.exp && client.exp * 1000 <= now)
    ) {
      try {
        if (!client.res.writableEnded && !client.res.destroyed) {
          client.res.end();
        }
      } catch {
        // ignore socket close errors
      }
      removeClient(client);
      continue;
    }

    try {
      client.res.write(': ping\n\n');
    } catch {
      removeClient(client);
    }
  }
}, 25_000);
heartbeatTimer.unref();

/**
 * Registers an SSE client response with connection caps and shared keepalive pings.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export function registerSseClient(req, res) {
  const { maxClients, maxPerUser, maxPerIp } = getLimits();
  const userId = req.user?.id ?? null;
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';

  if (clients.size >= maxClients) {
    res.setHeader('Retry-After', '30');
    return res.status(503).json({
      ok: false,
      error: 'Capacidad máxima de conexiones en tiempo real alcanzada',
      retryAfter: 30,
    });
  }

  let userCount = 0;
  let ipCount = 0;
  for (const c of clients) {
    if (userId !== null && c.userId === userId) userCount += 1;
    if (c.ip === ip) ipCount += 1;
  }

  if (userId !== null && userCount >= maxPerUser) {
    res.setHeader('Retry-After', '15');
    return res.status(429).json({
      ok: false,
      error: 'Demasiadas conexiones en tiempo real activas para este usuario',
      retryAfter: 15,
    });
  }

  if (ipCount >= maxPerIp) {
    res.setHeader('Retry-After', '15');
    return res.status(429).json({
      ok: false,
      error: 'Demasiadas conexiones en tiempo real activas desde esta IP',
      retryAfter: 15,
    });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-store, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const client = {
    res,
    userId,
    ip,
    exp: req.user?.exp ?? null,
    connectedAt: Date.now(),
  };

  clients.add(client);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    removeClient(client);
  };

  req.on('close', cleanup);
  res.on('close', cleanup);
  res.on('error', cleanup);
}

/**
 * Broadcasts a domain event to all connected SSE clients.
 * @param {string} event
 * @param {unknown} payload
 */
export function broadcastEvent(event, payload) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (client.res.writableEnded || client.res.destroyed || client.exp * 1000 <= Date.now()) {
      client.res.end();
      removeClient(client);
      continue;
    }
    try {
      client.res.write(data);
    } catch {
      removeClient(client);
    }
  }
}

export function closeAllSseClients() {
  for (const client of clients) {
    try {
      if (!client.res.writableEnded && !client.res.destroyed) {
        client.res.end();
      }
    } catch {
      // ignore socket errors during shutdown
    }
  }
  clients.clear();
}

export function getSseStats() {
  return {
    activeClients: clients.size,
  };
}
