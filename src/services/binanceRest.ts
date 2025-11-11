export type Side = "BUY" | "SELL";
export type OrderType = "LIMIT";
export type TimeInForce = "GTC";

const timeOffsetByBase: Record<string, number> = Object.create(null);

function resolveBase(baseUrl: string): string {
  if (baseUrl.startsWith('/binance')) return baseUrl;
  if (import.meta.env.DEV) return '/binance';
  return baseUrl;
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fetchServerTime(base: string): Promise<number> {
  const res = await fetch(`${base}/api/v3/time`);
  if (!res.ok) throw new Error(`Server time fetch failed: ${res.status} ${res.statusText}`);
  const { serverTime } = await res.json();
  if (typeof serverTime !== "number") throw new Error("Invalid serverTime payload");
  return serverTime;
}

async function ensureOffset(base: string): Promise<number> {
  if (Number.isFinite(timeOffsetByBase[base])) return timeOffsetByBase[base];
  const serverTime = await fetchServerTime(base);
  const offset = serverTime - Date.now();
  timeOffsetByBase[base] = offset;
  return offset;
}

async function signedOnce(
  base: string,
  apiKey: string,
  apiSecret: string,
  path: string,
  method: "GET" | "POST" | "DELETE",
  params: Record<string, string | number | boolean | undefined>,
  offset: number
) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null) p.append(k, String(v)); });
  const ts = Date.now() + offset;
  p.set("timestamp", String(ts));
  if (!p.has("recvWindow")) p.set("recvWindow", "5000");

  const payload = p.toString();
  const signature = await hmacSha256Hex(apiSecret, payload);
  p.set("signature", signature);

  const url = `${base}/api/v3${path}${method === "GET" ? `?${p.toString()}` : ""}`;

  const res = await fetch(url, {
    method,
    headers: { "X-MBX-APIKEY": apiKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: method === "GET" ? undefined : p.toString(),
  });

  const txt = await res.text();
  let json: any; try { json = JSON.parse(txt); } catch { json = txt; }
  if (!res.ok) {
    const err: any = new Error(`REST ${method} ${path} failed: ${res.status} ${res.statusText} :: ${JSON.stringify(json)}`);
    err.__binance_code = json?.code;
    err.__binance_msg = json?.msg;
    throw err;
  }
  return json;
}

async function signedFetchWithRetry(
  baseUrl: string, apiKey: string, apiSecret: string,
  path: string, method: "GET" | "POST" | "DELETE",
  params: Record<string, string | number | boolean | undefined>
) {
  const base = resolveBase(baseUrl);
  let offset = await ensureOffset(base);
  try {
    return await signedOnce(base, apiKey, apiSecret, path, method, params, offset);
  } catch (e: any) {
    if (e?.__binance_code === -1021 || String(e?.__binance_msg ?? "").toLowerCase().includes("timestamp")) {
      const serverTime = await fetchServerTime(base);
      offset = serverTime - Date.now();
      timeOffsetByBase[base] = offset;
      return await signedOnce(base, apiKey, apiSecret, path, method, params, offset);
    }
    throw e;
  }
}

export function restClient(baseUrl: string, apiKey: string, apiSecret: string) {
  return {
    createOrder: (args: {
      symbol: string; side: Side; type: OrderType; timeInForce: TimeInForce;
      price: string; quantity: string; newClientOrderId?: string;
    }) => signedFetchWithRetry(baseUrl, apiKey, apiSecret, "/order", "POST", args),

    getAllOrders: (args: { symbol: string; limit?: number; orderId?: number; startTime?: number; endTime?: number; }) =>
      signedFetchWithRetry(baseUrl, apiKey, apiSecret, "/allOrders", "GET", args),

    getMyTrades: (args: { symbol: string; limit?: number; fromId?: number; startTime?: number; endTime?: number; }) =>
      signedFetchWithRetry(baseUrl, apiKey, apiSecret, "/myTrades", "GET", args),

    getAccount: () =>
      signedFetchWithRetry(baseUrl, apiKey, apiSecret, "/account", "GET", {}),
  };
}
