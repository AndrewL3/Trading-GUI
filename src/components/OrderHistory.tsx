import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { restClient } from "../services/binanceRest";

type Order = {
    orderId: number;
    clientOrderId: string;
    time: number;
    symbol: string;
    price: string;
    origQty: string;
    executedQty: string;
    side: "BUY" | "SELL";
    status: string;
}

const format = (v: string | number | undefined) => {
    if (v === undefined || v === null || v === "") return "—";
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isFinite(n)) return "—";
    return n.toFixed(2);
};

export default function OrderHistory({ symbol }: { symbol: string}) {
    const { apiKey, apiSecret, baseUrl, isConfigured } = useAuth();
    const [open, setOpen] = useState(true);
    const [rows, setRows] = useState<Order[]>([]);
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function load() {
        if (!isConfigured) return;
        try {
            setBusy(true);
            setErr(null);
            const rc = restClient(baseUrl, apiKey, apiSecret);
            const out = await rc.getAllOrders({ symbol, limit:50 });
            setRows([...out].sort((a: Order, b: Order) => b.time - a.time));
        } catch (e: any) {
            setErr(e?.message ?? String(e));
        } finally {
            setBusy(false);
        }
    }

    useEffect(() => {
        load();
    }, [symbol, isConfigured]);


    return (
        <div className="panel collapsible">
            <button
                type="button"
                className="panel-head"
                aria-expanded={open}
                onClick={() => setOpen(v => !v)}
            >
                <span className="panel-chev">▸</span>
                <span className="panel-title">Order History — {symbol}</span>
            </button>
            {open && (
                <div className="panel-body">
            {!isConfigured && <div className="warn">Enter keys to view history.</div>}
            {busy && <div className="note">Loading...</div>}
            {err && <div className="error">{err}</div>}
            <div className="table">
                <div className="thead">
                    <div>Time</div>
                    <div>Side</div>
                    <div>Price</div>
                    <div>Qty</div>
                    <div>Status</div>
                    <div>OrderId</div>
                </div>
        {rows.map((r) => (
          <div className="trow" key={r.orderId}>
            <div>{new Date(r.time).toLocaleString()}</div>
            <div>{r.side}</div>
            <div>{format(r.price)}</div>
            <div>{format(r.origQty)}</div>
            <div>{r.status}</div>
            <div>{r.orderId}</div>
          </div>
        ))}
        {!busy && isConfigured && rows.length === 0 && (
            <div className="note">No orders yet.</div>
        )}
        </div>
        <div className="form-actions">
            <button onClick={load} disabled={!isConfigured}>
                Refresh
            </button>
            </div>
        </div>
        )}
    </div>
    );
}