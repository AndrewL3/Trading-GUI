import { useEffect, useRef, useState } from "react";
import { connectBinanceMarketStream } from "./services/binanceMarketStream";

import btcLogo from "./assets/btsc.png";
import ethLogo from "./assets/eth.png";



const SYMBOL_CONFIG = [
  { symbol: "btcusdt", label: "BTC/USDT", logo: btcLogo },
  { symbol: "ethusdt", label: "ETH/USDT", logo: ethLogo },
] as const;

type PriceMap = Record<string, number | undefined>;

export default function App() {
  const [prices, setPrices] = useState<PriceMap>(() =>
    Object.fromEntries(SYMBOL_CONFIG.map((c) => [c.symbol, undefined]))
  );


  const prevRef = useRef<PriceMap>({});

  useEffect(() => {
    const symbols = SYMBOL_CONFIG.map((c) => c.symbol);
    const ws = connectBinanceMarketStream(symbols, (symbol, price) => {
      setPrices((prev) => {
      const prevPrice = prev[symbol];
      prevRef.current[symbol] = prevPrice;
      return { ...prev, [symbol]: price };
    });
  });

  return () => ws.close();
}, []);


  const fmt = (n: number | undefined) =>
    typeof n === "number"
      ? `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
      : "—";

  const colorAndArrow = (symbol: string) => {
    const curr = prices[symbol];
    const prev = prevRef.current[symbol];
    if (typeof curr === "number" && typeof prev === "number") {
      if (curr > prev) return { color: "rgb(87, 187, 118)", arrow: " ▲" };
      if (curr < prev) return { color: "rgb(239, 83, 80)", arrow: " ▼" };
    }
    return { color: "white", arrow: "" };
  };

  const Row = (label: string, symbol: string, logo: string) => {
    const { color, arrow } = colorAndArrow(symbol);
    return (
      <div key={symbol} className="row">
        <div className="left">
          <img className="logo" src={logo} alt={`${label} logo`} />
          <div>
            <span className="symbol">{label}</span>
            <span className="pair">{symbol.toUpperCase()}</span>
          </div>
        </div>
        <div className="right">
          <span className="price" style={{ color }}>
            {fmt(prices[symbol])}
            {arrow}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">Watchlist</h1>
      </header>
      <div className="list">
        {SYMBOL_CONFIG.map(({ symbol, label, logo }) => Row(label, symbol, logo))}
      </div>
    <p className="note">Last updated: {new Date().toLocaleTimeString()}</p>
    </div>
  );
}






