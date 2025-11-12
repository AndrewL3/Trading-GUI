export type Side = "BUY" | "SELL";
export type OrderType = "LIMIT";
export type TimeInForce = "GTC";

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signedFetch(
  baseUrl: string,
  apiKey: string,
  apiSecret: string,
  path: string,
  method: "GET" | "POST" | "DELETE",
  params: Record<string, string | number | boolean | undefined>
) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null) p.append(k, String(v)); });
  p.set("timestamp", String(Date.now()));
  if (!p.has("recvWindow")) p.set("recvWindow", "5000");

  const payload = p.toString();
  const signature = await hmacSha256Hex(apiSecret, payload);
  p.set("signature", signature);

const base = import.meta.env.DEV ? '/binance' : (baseUrl || 'https://testnet.binance.vision/api');
const url = `${base}/api/v3${path}${method === 'GET' ? `?${p.toString()}` : ''}`;


  const res = await fetch(url, {
    method,
    headers: { "X-MBX-APIKEY": apiKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: method === "GET" ? undefined : p.toString(),
  });

  const txt = await res.text();
  if (!res.ok) {
    let detail: any;
    try {
      detail = JSON.parse(txt);
    } catch {
      detail = txt;
    }
    throw new Error(
      `REST ${method} ${path} failed: ${res.status} ${res.statusText} :: ${JSON.stringify(detail)}`
    );
  }
  try {
    return JSON.parse(txt);
  } catch {
    return txt;
  }
}

export function restClient(baseUrl: string, apiKey: string, apiSecret: string) {
  return {
    createOrder: (args: {
      symbol: string;
      side: Side;
      type: OrderType;
      timeInForce: TimeInForce;
      price: string;
      quantity: string;
      newClientOrderId?: string;
    }) => signedFetch(baseUrl, apiKey, apiSecret, "/order", "POST", args),

    getAllOrders: (args: {
      symbol: string;
      limit?: number;
      orderId?: number;
      startTime?: number;
      endTime?: number;
    }) => signedFetch(baseUrl, apiKey, apiSecret, "/allOrders", "GET", args),

    getMyTrades: (args: {
      symbol: string;
      limit?: number;
      fromId?: number;
      startTime?: number;
      endTime?: number;
    }) => signedFetch(baseUrl, apiKey, apiSecret, "/myTrades", "GET", args),

    getAccount: () => signedFetch(baseUrl, apiKey, apiSecret, "/account", "GET", {}),
  };
}
