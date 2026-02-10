import { supabase } from "@/lib/supabase";

export default async function CustomersPage({ searchParams }: any) {
  const q = (searchParams?.q || "").trim();

  const query = supabase.from("customers").select("*").order("created_at", { ascending: false }).limit(200);
  const { data: customers } = q ? await query.ilike("phone", `%${q}%`) : await query;

  return (
    <div className="grid">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Customers</h2>
        <form className="row" action="/customers">
          <input name="q" placeholder="Search by phone..." defaultValue={q} style={{ padding: 10, width: 280 }} />
          <button style={{ padding: "10px 14px" }}>Search</button>
          <a href="/customers/new">+ Add Customer</a>
        </form>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(customers || []).map((c: any) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.full_name}</td>
                <td>{c.phone}</td>
                <td>{c.email || "—"}</td>
                <td><a href={`/customers/${c.id}`}>Open</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}