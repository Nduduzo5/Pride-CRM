import { supabase } from "@/lib/supabase";
import { formatMoney } from "@/lib/utils";

export default async function Dashboard() {
  const [{ data: jobs }, { data: customers }] = await Promise.all([
    supabase.from("job_balances").select("*").order("received_at", { ascending: false }).limit(50),
    supabase.from("customers").select("id", { count: "exact", head: true }),
  ]);

  const totalOutstanding = (jobs || []).reduce((acc, j: any) => acc + Number(j.balance_due || 0), 0);
  const readyCount = (jobs || []).filter((j: any) => j.status === "READY").length;
  const cleaningCount = (jobs || []).filter((j: any) => j.status === "CLEANING").length;

  return (
    <div className="grid">
      <div className="grid3">
        <div className="card">
          <div style={{ opacity: 0.7 }}>Customers</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{customers?.length ?? customers?.count ?? "—"}</div>
        </div>
        <div className="card">
          <div style={{ opacity: 0.7 }}>Outstanding</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{formatMoney(totalOutstanding)}</div>
        </div>
        <div className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <div style={{ opacity: 0.7 }}>Workload</div>
              <div style={{ fontSize: 14 }}>
                <span className="badge">CLEANING: {cleaningCount}</span>{" "}
                <span className="badge">READY: {readyCount}</span>
              </div>
            </div>
            <a href="/intake">+ New Intake</a>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Recent Jobs</h2>
          <a href="/jobs">View all</a>
        </div>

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
                  <div style={{ fontWeight: 700 }}>{j.job_code}</div>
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