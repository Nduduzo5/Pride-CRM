"use client";

import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteCustomerButton({ customerId, customerName }: { customerId: string; customerName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onDelete() {
    const ok = window.confirm(
      `Delete ${customerName || "this customer"}? This removes the customer from the database and may fail if related records are protected.`,
    );
    if (!ok) return;

    setLoading(true);
    setErr(null);

    const { error } = await supabase.from("customers").delete().eq("id", customerId);
    setLoading(false);

    if (error) {
      setErr(error.message);
      return;
    }

    router.push("/customers");
    router.refresh();
  }

  return (
    <div>
      <button
        onClick={onDelete}
        disabled={loading}
        style={{ padding: "10px 14px", background: "#6b0000", border: "1px solid #6b0000", color: "#fff", borderRadius: 10 }}
      >
        {loading ? "Deleting..." : "Delete customer"}
      </button>
      {err && <div style={{ color: "crimson", marginTop: 8 }}>{err}</div>}
    </div>
  );
}
