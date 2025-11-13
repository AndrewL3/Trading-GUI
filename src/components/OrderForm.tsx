import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { restClient } from "../services/binanceRest";
import type { Side } from "../services/binanceRest";

type OrderFormProps = {
    initialSymbol?: string;
    initialPrice?: string;
    onCreated?: (symbol: string) => void;
    symbols: string[];
};

export default function OrderForm({ initialSymbol, initialPrice, onCreated, symbols }: OrderFormProps) {
    const { apiKey, apiSecret, baseUrl, isConfigured } = useAuth();
    const [open, setOpen] = useState(true);
    const [symbol, setSymbol] = useState(initialSymbol || symbols[0]);
    const [side, setSide] = useState<Side>("BUY");
    const [price, setPrice] = useState(initialPrice || "");
    const [qty, setQty] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    const [ok, setOk] = useState<string | null>(null);

    useEffect(() => {
        if (initialSymbol) setSymbol(initialSymbol);
    }, [initialSymbol]);

    useEffect(() => {
        if (initialPrice !== undefined) setPrice(initialPrice || "");
    }, [initialPrice]);

    const canSubmit = isConfigured && symbol && side && price && qty && !busy;

    async function submit() {
        setErr(null);
        setOk(null);
        if (!canSubmit) return;
        try {
            setBusy(true);
            const rc = restClient(baseUrl, apiKey, apiSecret);
            const payload = {
                symbol,
                side,
                type: "LIMIT" as const,
                timeInForce: "GTC" as const,
                price: String(price),
                quantity: String(qty),
            };
            const out = await rc.createOrder(payload);
            setOk(`Order accepted: ${out.orderId ?? ""}`);
            onCreated?.(symbol);
        } catch (e: any) {
            const msg = e?.message ?? String(e);
            setErr(msg);
        } finally {
            setBusy(false);
        }
    }

    function reset() {
        setSide("BUY");
        setQty("");
        setOk(null);
        setErr(null);
    }

    return (
        <div className="panel collapsible">
            <button
                type="button"
                className="panel-head"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
            >
                <span className="panel-chev">▸</span>
                <span className="panel-title">Create Limit order</span>
            </button>
            {open && (
                <div className="panel-body">
            {!isConfigured && (
                <div className="warn">Enter API key/secret to enable trading.</div>
            )}

            <div className="form-row">
                <label>Symbol</label>
                <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
                    {symbols.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>

            <div className="form-row">
                <label>Side</label>
                <div className="seg">
                    <button
                      type="button"
                      className={side === "BUY" ? "seg-on" : ""}
                      onClick={() => setSide("BUY")}
                    >
                      BUY
                    </button>
                    <button
                      type="button"
                      className={side === "SELL" ? "seg-on" : ""}
                      onClick={() => setSide("SELL")}
                      >
                      SELL
                      </button>
                </div>
            </div> 

            <div className="form-row">
                <label>Price</label>
                <input
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                />
            </div>
            

            <div className="form-row">
                <label>Quantity</label>
                <input
                  inputMode="decimal"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
            </div>

            <div className="form-actions">
                <button onClick={submit} disabled={!canSubmit}>
                    {busy ? "Submitting..." : "Submit"}
                </button>
                <button onClick={reset} type="button">
                    Reset
                </button>
            </div>
            
            {err && <div className="error">{err}</div>}
            {ok && <div className="ok">{ok}</div>}
            </div>
            )}
        </div>
    );
}

