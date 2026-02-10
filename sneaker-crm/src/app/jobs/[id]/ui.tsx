"use client";

import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function JobActions({ jobId, currentStatus }: { jobId: string; currentStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus || "RECEIVED");
  const [amount, setAmount] = useState("0");
  const [method, setMethod] = useState("CASH");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function saveStatus() {
    setLoading(true);
    setErr(null);
    const { error } = await supabase.from("jobs").update({ status }).eq("id", jobId);
    if (error) setErr(error.message);
    setLoading(false);
    router.refresh();
  }

  async function addPayment() {
    setLoading(true);
    setErr(null);
    const val = Number(amount || 0);
    if (val <= 0) {
      setErr("Payment must be greater than 0.");
      setLoading(false);
      return;
    }
    const { error } = await supabase.from("payments").insert({ job_id: jobId, amount: val, method });
    if (error) setErr(error.message);
    setLoading(false);
    setAmount("0");
    router.refresh();
  }

  return (
    <div className="card">
      <div className="grid2">
        <div>
          <div style={{ fontWeight: 700 }}>Update Status</div>
          <div className="row" style={{ marginTop: 8 }}>
            <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ padding: 10, minWidth: 220 }}>
              <option value="RECEIVED">RECEIVED</option>
              <option value="CLEANING">CLEANING</option>
              <option value="READY">READY</option>
              <option value="COLLECTED">COLLECTED</option>
            </select>
            <button disabled={loading} onClick={saveStatus} style={{ padding: "10px 14px" }}>
              Save
            </button>
          </div>
          <div style={{ opacity: 0.7, fontSize: 12, marginTop: 8 }}>
            Tip: Only mark <b>COLLECTED</b> after verifying sneaker photos + receiving final payment.
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 700 }}>Add Payment</div>
          <div className="row" style={{ marginTop: 8 }}>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} style={{ padding: 10, width: 140 }} placeholder="Amount" />
            <select value={method} onChange={(e) => setMethod(e.target.value)} style={{ padding: 10 }}>
              <option value="CASH">CASH</option>
              <option value="EFT">EFT</option>
              <option value="CARD">CARD</option>
            </select>
            <button disabled={loading} onClick={addPayment} style={{ padding: "10px 14px" }}>
              Add
            </button>
          </div>
        </div>
      </div>

      {err && <div style={{ color: "crimson", marginTop: 10 }}>{err}</div>}
    </div>
  );
}