import { useEffect, useState } from "react";
import { connectBinanceMarketStream } from "./services/binanceMarketStream";

type PriceMap = { [symbol: string]: number | undefined };

export default function App() {
  const [prices, setPrices] = useState<PriceMap>({
    btcusdt: undefined,
    ethusdt: undefined,
  });

  useEffect(() => {
    const ws = connectBinanceMarketStream(["btcusdt", "ethusdt"], (symbol, price) => {
      setPrices((prev) => ({ ...prev, [symbol]: price }));
    });
    
    return () => ws.close();
  }, []);

  const fmt = (n: number | undefined) =>
    typeof n === "number" ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—";

  return (
    <>
      <h1>Watchlist</h1>
      <div>BTC/USDT: <span>{fmt(prices.btcusdt)}</span></div>
      <div>ETH/USDT: <span>{fmt(prices.ethusdt)}</span></div>
    </>
  );
}

