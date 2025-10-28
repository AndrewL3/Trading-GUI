export function connectBinanceMarketStream(
  symbols: string[],
  onPrice: (symbol: string, price: number) => void
): WebSocket {
  const streamQuery = symbols.map((s) => `${s}@ticker`).join("/");
  const url = `wss://stream.binance.com:9443/stream?streams=${streamQuery}`;
  const ws = new WebSocket(url);

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      const stream = msg?.stream;
      const d = msg?.data;
      if (!stream || !d) return;
      const symbol = String(stream).split("@")[0];
      const price = Number(d.c ?? d.lastPrice);

      if (Number.isFinite(price)) {
        onPrice(symbol, price);
      }
    } catch (e) {
      console.error("WebSocket parse error", e);
    }
  };

  ws.onerror = (e) => console.error("WebSocket error", e);
  ws.onclose = () => console.warn("WebSocket closed");

  return ws;
}
