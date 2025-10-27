import { useEffect, useRef, useState } from "react";
import { connectBinanceMarketStream } from "./services/binanceMarketStream";

type PriceMap = { [symbol: string]: number | undefined };

export default function App() {
  const [prices, setPrices] = useState<PriceMap>({
    btcusdt: undefined,
    ethusdt: undefined,
  });

  const prevPricesRef = useRef<PriceMap>({});

  useEffect(() => {
    const ws = connectBinanceMarketStream(["btcusdt", "ethusdt"], (symbol, price) => {
      setPrices((prev) => ({ ...prev, [symbol]: price }));
    });
    return () => ws.close();
  }, []);

  useEffect(() => {
    prevPricesRef.current = prices;
  }, [prices]);

  const fmt = (n: number | undefined) =>
    typeof n === "number"
      ? n.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : "—";

  const priceColor = (symbol: keyof PriceMap) => {
    const curr = prices[symbol];
    const prev = prevPricesRef.current[symbol];
    if (typeof curr === "number" && typeof prev === "number") {
      if (curr > prev) return "green";
      if (curr < prev) return "red";
    }
    return "black";
  };

  return (
    <>
      <h1>Watchlist</h1>
      <div>
        BTC/USDT:{" "}
        <span style={{ color: priceColor("btcusdt") }}>
          {fmt(prices.btcusdt)}
        </span>
      </div>
      <div>
        ETH/USDT:{" "}
        <span style={{ color: priceColor("ethusdt") }}>
          {fmt(prices.ethusdt)}
        </span>
      </div>
    </>
  );
}
