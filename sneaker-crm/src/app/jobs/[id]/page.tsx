import { supabase } from "@/lib/supabase";
import { formatMoney } from "@/lib/utils";
import JobActions from "./ui";

export default async function JobDetail({ params }: any) {
  const id = params.id;

  const [{ data: balance }, { data: job }, { data: sneakers }, { data: payments }] = await Promise.all([
    supabase.from("job_balances").select("*").eq("job_id", id).single(),
    supabase.from("jobs").select("*").eq("id", id).single(),
    supabase.from("sneakers").select("*").eq("job_id", id),
    supabase.from("payments").select("*").eq("job_id", id).order("paid_at", { ascending: false }),
  ]);

  const sneakerIds = (sneakers || []).map((s: any) => s.id);

  const [{ data: photos }, { data: services }] = sneakerIds.length
    ? await Promise.all([
        supabase.from("sneaker_photos").select("*").in("sneaker_id", sneakerIds),
        supabase.from("sneaker_services").select("*").in("sneaker_id", sneakerIds),
      ])
    : [{ data: [] as any[] }, { data: [] as any[] }];

  const { data: customer } = job
    ? await supabase.from("customers").select("*").eq("id", job.customer_id).single()
    : { data: null as any };

  const photoMap = new Map<string, any[]>();
  (photos || []).forEach((p: any) => {
    const arr = photoMap.get(p.sneaker_id) || [];
    arr.push(p);
    photoMap.set(p.sneaker_id, arr);
  });

  const serviceMap = new Map<string, any[]>();
  (services || []).forEach((service: any) => {
    const arr = serviceMap.get(service.sneaker_id) || [];
    arr.push(service);
    serviceMap.set(service.sneaker_id, arr);
  });

  return (
    <div className="grid">
      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>{balance?.job_code}</h2>
            <div style={{ opacity: 0.7 }}>
              {customer?.full_name} • {customer?.phone}
            </div>
          </div>
          <div className="row">
            <span className="badge">{balance?.status}</span>
            <span className="badge">Balance: {formatMoney(balance?.balance_due || 0)}</span>
          </div>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <div className="badge">Total: {formatMoney(balance?.total_amount || 0)}</div>
          <div className="badge">Paid: {formatMoney(balance?.amount_paid || 0)}</div>
          <div style={{ opacity: 0.7, fontSize: 12 }}>
            Received: {new Date(balance?.received_at).toLocaleString()}
            {balance?.expected_at ? ` • Expected: ${new Date(balance.expected_at).toLocaleString()}` : ""}
          </div>
        </div>
      </div>

      <JobActions jobId={id} currentStatus={balance?.status} />

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Sneakers (Verification)</h3>
        {(sneakers || []).map((s: any) => (
          <div key={s.id} style={{ borderTop: "1px solid #eee", paddingTop: 12, marginTop: 12 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div style={{ fontWeight: 800 }}>
                {s.brand || "Brand?"} {s.model || ""} • Size {s.size || "?"} • {s.color || "Color?"}
              </div>
              <span className="badge">{s.cleaning_type || "—"}</span>
            </div>
            {s.condition_notes && <div style={{ opacity: 0.75, marginTop: 6 }}>Notes: {s.condition_notes}</div>}

            <div style={{ marginTop: 10 }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Services</div>
              {(serviceMap.get(s.id) || []).length > 0 ? (
                <div className="row" style={{ flexWrap: "wrap" }}>
                  {(serviceMap.get(s.id) || []).map((service: any) => (
                    <span key={service.id} className="badge">
                      {service.service_name}: {formatMoney(service.price || 0)}
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ opacity: 0.6 }}>No detailed services captured.</div>
              )}
            </div>

            <div className="row" style={{ marginTop: 10 }}>
              {(photoMap.get(s.id) || []).slice(0, 4).map((p: any) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.url} alt="sneaker" style={{ width: 160, height: 120, objectFit: "cover", borderRadius: 10, border: "1px solid #eee" }} />
              ))}
              {(photoMap.get(s.id) || []).length === 0 && <div style={{ opacity: 0.6 }}>No photos uploaded.</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Payments</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Method</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {(payments || []).map((p: any) => (
              <tr key={p.id}>
                <td>{new Date(p.paid_at).toLocaleString()}</td>
                <td>
                  <span className="badge">{p.method}</span>
                </td>
                <td style={{ fontWeight: 800 }}>{formatMoney(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
