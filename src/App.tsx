import { useEffect, useRef, useState } from "react";
import { connectBinanceMarketStream } from "./services/binanceMarketStream";
import btcLogo from "./assets/btc.jpg"; 
import ethLogo from "./assets/eth.png";

type PriceMap = { [symbol: string]: number | undefined };

export default function App() {
  const [prices, setPrices] = useState<PriceMap>({
    btcusdt: undefined,
    ethusdt: undefined,
  });


  const prevRef = useRef<PriceMap>({});

  useEffect(() => {
    const ws = connectBinanceMarketStream(["btcusdt", "ethusdt"], (symbol, price) => {
      setPrices((prev) => ({ ...prev, [symbol]: price }));
    });
    return () => ws.close();
  }, []);


  useEffect(() => {
    prevRef.current = prices;
  }, [prices]);

  const fmt = (n: number | undefined) =>
    typeof n === "number"
      ? `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
      : "—";

  const colorAndArrow = (symbol: keyof PriceMap) => {
    const curr = prices[symbol];
    const prev = prevRef.current[symbol];
    if (typeof curr === "number" && typeof prev === "number") {
      if (curr > prev) return { color: "rgb(87, 187, 118)", arrow: " ▲" };
      if (curr < prev) return { color: "rgb(239, 83, 80)", arrow: " ▼" };
    }
    return { color: "white", arrow: "" }; 
  };

  const Row = (
    label: "BTC/USDT" | "ETH/USDT",
    symbol: "btcusdt" | "ethusdt",
    logo: string
  ) => {
    const { color, arrow } = colorAndArrow(symbol);
    return (
      <div className="row">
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
        {Row("BTC/USDT", "btcusdt", btcLogo)}
        {Row("ETH/USDT", "ethusdt", ethLogo)}
      </div>

    

    </div>
  );
}
