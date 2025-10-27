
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
      const price = Number(msg?.data?.c);  
      if (stream && Number.isFinite(price)) {
        const symbol = stream.split("@")[0];
        onPrice(symbol, price);
      }
    } catch (e) {
      console.error("WebSocket parse error:", e);
    }
  };

  ws.onerror = (e) => console.error("WebSocket error:", e);
  ws.onclose = () => console.warn("WebSocket closed");

  return ws; 
}
