"use client";

import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewCustomer() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErr(null);

    const fd = new FormData(e.currentTarget);
    const full_name = String(fd.get("full_name") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const email = String(fd.get("email") || "").trim() || null;
    const notes = String(fd.get("notes") || "").trim() || null;

    if (!full_name || !phone) {
      setErr("Full name and phone are required.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.from("customers").insert({ full_name, phone, email, notes }).select("*").single();
    if (error) {
      setErr(error.message);
      setLoading(false);
      return;
    }
    router.push(`/customers/${data.id}`);
    router.refresh();
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Add Customer</h2>
      <form onSubmit={onSubmit} className="grid">
        <div className="grid2">
          <div>
            <div>Full Name</div>
            <input name="full_name" style={{ padding: 10, width: "100%" }} />
          </div>
          <div>
            <div>Phone</div>
            <input name="phone" style={{ padding: 10, width: "100%" }} />
          </div>
        </div>

        <div className="grid2">
          <div>
            <div>Email</div>
            <input name="email" style={{ padding: 10, width: "100%" }} />
          </div>
          <div>
            <div>Notes</div>
            <input name="notes" style={{ padding: 10, width: "100%" }} />
          </div>
        </div>

        {err && <div style={{ color: "crimson" }}>{err}</div>}

        <button disabled={loading} style={{ padding: "10px 14px", width: 160 }}>
          {loading ? "Saving..." : "Save"}
        </button>
      </form>
    </div>
  );
}