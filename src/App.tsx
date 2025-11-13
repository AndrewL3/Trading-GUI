import { useEffect, useRef, useState } from "react";
import { connectBinanceMarketStream } from "./services/binanceMarketStream";
import { useAuth } from "./context/AuthContext";
import OrderForm from "./components/OrderForm";
import OrderHistory from "./components/OrderHistory";
import TradeHistory from "./components/TradeHistory";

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
  const wsRef = useRef<WebSocket | null>(null);
  const symbolsUpper = SYMBOL_CONFIG.map((s) => s.label.replace("/", ""));

  const [autoSymbol, setAutoSymbol] = useState<string>("BTCUSDT")
  const [autoPrice, setAutoPrice] = useState<string>("")
  const { apiKey, apiSecret, baseUrl, setKeys, resetKeys, isConfigured } = useAuth();
  const [tmpKey, setTmpKey] = useState(apiKey);
  const [tmpSecret, setTmpSecret] = useState(apiSecret);
  const [acctStatus, setAcctStatus] = useState<string>("");


  useEffect(() => {
    const symbols = SYMBOL_CONFIG.map((c) => c.symbol);
    const ws = connectBinanceMarketStream(symbols, (symbol, price) => {
      setPrices((prev) => {
        const prevPrice = prev[symbol];
        prevRef.current[symbol] = prevPrice;
        return { ...prev, [symbol]: price };
      });
    });
    wsRef.current = ws;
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


  async function validateKeys() {
    setAcctStatus("Validating...");
    try {
      const { restClient } = await import("./services/binanceRest");
      const rc = restClient(baseUrl, tmpKey, tmpSecret);
      await rc.getAccount();
      setAcctStatus("Validation successful!");
    } catch (e: any) {
      setAcctStatus(`Validation failed: ${e?.message ?? e}`);
    }
  }
  
  function onRowClick(lower: string) {
    const upper = lower.toUpperCase();
    setAutoSymbol(upper);
    const px = prices[lower];
    setAutoPrice(px !== undefined ? String(px) : "");
  }



  const Row = (label: string, symbol: string, logo: string) => {
    const { color, arrow } = colorAndArrow(symbol);
    return (
      <div key={symbol} className="row" role="button" onClick={() => onRowClick(symbol)}>
        <div className="left">
          <img className="logo" src={logo} alt={`${label} logo`} />
          <div className="desc">
            <div className="symbol">{label}</div>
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
    <div className="container">
      <header className="header">
        <h1>Trading GUI</h1>
      </header>

      <div className="grid">
        <div className="col">
          <h3>Watchlist</h3>
          <div className="list">
            {SYMBOL_CONFIG.map(({ symbol, label, logo }) => Row(label, symbol, logo))}
          </div>
          <p className="note">
            Click a ticker to reset and populate the order form with symbol + current price.
          </p>
          <div className="panel usage">
            <h3>Usage</h3>
            <div className="steps">
              <div>Authenticate with GitHub on the Binance Spot Test network site <a href="https://testnet.binance.vision/" target="_blank">here</a>.
              Generate and enter the API key and the secret key, press "Validate" and then "Use Keys".
              </div>
            
            </div>
            <div className="callout">
              <b>Note:</b> If you see a timestamp error (code <code>-1021</code>) when attempting to validate, your machine's system clock may be out of sync.
              Sync your OS time and then revalidate.
            <br />
          </div>
          
</div> 
            <p className="note">Last updated: {new Date().toLocaleTimeString()}</p>

        </div>

        <div className="col">
          <div className="panel">
            <h3>Enter your keys</h3>
            <div className="form-row">
              <label>API Key:</label>
              <input value={tmpKey} onChange={(e) => setTmpKey(e.target.value)} />
            </div>
            <div className="form-row">
              <label>Secret Key:</label>
              <input value={tmpSecret} onChange={(e) => setTmpSecret(e.target.value)} />
            </div>
            <div className="form-actions">
              <button
                onClick={() => {
                  setKeys({ apiKey: tmpKey, apiSecret: tmpSecret});
                }}
              >
                Use Keys
              </button>
              <button
                type="button"
                onClick={() => {
                  setTmpKey("");
                  setTmpSecret("");
                  resetKeys();
                  setAcctStatus("");
                }}
              >
                Reset
              </button>
              <button type="button" onClick={validateKeys}>
                Validate
              </button>
            </div>
            {isConfigured ? (
              <div className="ok">Keys loaded.</div>
            ) : (
              <div className="warn">Trading disabled until keys are set.</div>
            )}
            {acctStatus && <div className="note">{acctStatus}</div>}
          </div>

      <OrderForm
        symbols={symbolsUpper}
        initialSymbol={autoSymbol}
        initialPrice={autoPrice}
        onCreated={() => {
        }}
        />
      <OrderHistory symbol={autoSymbol}/>
      <TradeHistory symbol={autoSymbol}/>
        </div>
      </div>

      
    </div>
  );
}




