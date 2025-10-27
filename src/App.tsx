import { useEffect, useState } from "react";


type PriceMap = { [symbol: string]: number | undefined };

export default function App() {
  const [prices, setPrices] = useState<PriceMap>({
    btcusdt: undefined,
    ethusdt: undefined,
  });


  return (
    <>
      <h1>Watchlist</h1>
      <div>
        BTC/USDT: <span>{(prices.btcusdt)}</span>
      </div>
      <div>
        ETH/USDT: <span>{(prices.ethusdt)}</span>
      </div>
    </>
  );
}
