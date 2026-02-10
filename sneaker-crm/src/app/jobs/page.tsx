import { supabase } from "@/lib/supabase";
import { formatMoney } from "@/lib/utils";

export default async function JobsPage({ searchParams }: any) {
  const q = (searchParams?.q || "").trim();

  const base = supabase.from("job_balances").select("*").order("received_at", { ascending: false }).limit(200);
  const { data: jobs } = q ? await base.ilike("job_code", `%${q}%`) : await base;

  return (
    <div className="grid">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Jobs</h2>
        <form className="row" action="/jobs">
          <input name="q" placeholder="Search by job code..." defaultValue={q} style={{ padding: 10, width: 280 }} />
          <button style={{ padding: "10px 14px" }}>Search</button>
        </form>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Status</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Balance</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(jobs || []).map((j: any) => (
              <tr key={j.job_id}>
                <td>
                  <div style={{ fontWeight: 800 }}>{j.job_code}</div>
                  <div style={{ opacity: 0.7, fontSize: 12 }}>{new Date(j.received_at).toLocaleString()}</div>
                </td>
                <td><span className="badge">{j.status}</span></td>
                <td>{formatMoney(j.total_amount)}</td>
                <td>{formatMoney(j.amount_paid)}</td>
                <td style={{ fontWeight: 700 }}>{formatMoney(j.balance_due)}</td>
                <td><a href={`/jobs/${j.job_id}`}>Open</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}