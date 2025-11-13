import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { restClient } from "../services/binanceRest";

type Trade = {
    id: number;
    time: number;
    price: string;
    qty: string;
    commission: string;
    isBuyer: boolean;
};

const format = (v: string | number | undefined) => {
    if (v === undefined || v === null || v === "") return "—"
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isFinite(n)) return "—";
    return n.toFixed(2);
}

export default function TradeHistory({ symbol }: { symbol:string }) {
    const { apiKey, apiSecret, baseUrl, isConfigured } = useAuth();
    const [rows, setRows] = useState<Trade[]>([]);
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function load() {
        if (!isConfigured) return;
        try {
            setBusy(true);
            setErr(null);
            const rc = restClient(baseUrl, apiKey, apiSecret);
            const out = await rc.getMyTrades({ symbol, limit: 100 });
            setRows([...out].sort((a: Trade, b: Trade) => b.time - a.time));
        }   catch (e: any) {
            setErr(e?.message ?? String (e));
        }   finally {
            setBusy(false);
        }
    }

    useEffect(() => {
        load();
    }, [symbol, isConfigured]);

    return (
        <div className="panel">
            <h3>Trade History — {symbol}</h3>
            {!isConfigured && <div className="warn">Enter keys to view history.</div>}
            {busy && <div className="note">Loading...</div>}
            {err && <div className="error">{err}</div>}
            <div className="table">
                <div className="thead">
                    <div>Time</div>
                    <div>Side</div>
                    <div>Price</div>
                    <div>Qty</div>
                    <div>OrderId</div>
                </div>
                {rows.map((r) => (
                   <div className="trow" key={r.id}>
                      <div>{new Date(r.time).toLocaleString()}</div>
                      <div>{r.isBuyer ? "BUY" : "SELL"}</div>
                      <div>{format(r.price)}</div>
                      <div>{format(r.qty)}</div>
                      <div>{r.id}</div>
                    </div>
                ))}
                {!busy && isConfigured && rows.length === 0 && (
                    <div className="note">No trades yet.</div>
                )}
            </div>
            <div className="form-actions">
                <button onClick={load} disabled={!isConfigured}>
                    Refresh
                </button>
            </div>
        </div>
    );
}
