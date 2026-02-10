import { supabase } from "@/lib/supabase";
import { formatMoney } from "@/lib/utils";
import DeleteCustomerButton from "./delete-customer-button";

export default async function CustomerDetail({ params }: any) {
  const id = params.id;

  const { data: customer } = await supabase.from("customers").select("*").eq("id", id).single();
  const { data: jobs } = await supabase.from("job_balances").select("*").eq("customer_id", id).order("received_at", { ascending: false });

  const outstanding = (jobs || []).reduce((acc, j: any) => acc + Number(j.balance_due || 0), 0);

  return (
    <div className="grid">
      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>{customer?.full_name || "Customer"}</h2>
            <div style={{ opacity: 0.7 }}>{customer?.phone}</div>
          </div>
          <div className="row">
            <div className="badge">Outstanding: {formatMoney(outstanding)}</div>
            <DeleteCustomerButton customerId={id} customerName={customer?.full_name || "Customer"} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h3 style={{ margin: 0 }}>Jobs</h3>
          <a href={`/intake?phone=${encodeURIComponent(customer?.phone || "")}`}>+ New intake for this customer</a>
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
                <td style={{ fontWeight: 700 }}>{j.job_code}</td>
                <td>
                  <span className="badge">{j.status}</span>
                </td>
                <td>{formatMoney(j.total_amount)}</td>
                <td>{formatMoney(j.amount_paid)}</td>
                <td style={{ fontWeight: 700 }}>{formatMoney(j.balance_due)}</td>
                <td>
                  <a href={`/jobs/${j.job_id}`}>Open</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
