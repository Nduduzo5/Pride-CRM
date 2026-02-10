"use client";

import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";

type Service = {
  id: string;
  name: string;
  price: number;
  description: string | null;
};

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("0");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function loadServices() {
    const { data, error } = await supabase.from("services").select("id,name,price,description").order("name", { ascending: true });
    if (error) {
      setErr(error.message);
      return;
    }
    setServices(data || []);
  }

  useEffect(() => {
    loadServices();
  }, []);

  async function addService(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);

    if (!name.trim()) {
      setErr("Service name is required.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("services").insert({
      name: name.trim(),
      price: Number(price || 0),
      description: description.trim() || null,
    });

    setLoading(false);

    if (error) {
      setErr(error.message);
      return;
    }

    setName("");
    setPrice("0");
    setDescription("");
    loadServices();
  }

  return (
    <div className="grid">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>In-house Services</h2>
        <form onSubmit={addService} className="grid">
          <div className="grid2">
            <div>
              <div>Service name</div>
              <input value={name} onChange={(e) => setName(e.target.value)} style={{ padding: 10, width: "100%" }} />
            </div>
            <div>
              <div>Price (ZAR)</div>
              <input value={price} onChange={(e) => setPrice(e.target.value)} style={{ padding: 10, width: "100%" }} />
            </div>
          </div>
          <div>
            <div>Description (optional)</div>
            <input value={description} onChange={(e) => setDescription(e.target.value)} style={{ padding: 10, width: "100%" }} />
          </div>
          {err && <div style={{ color: "crimson" }}>{err}</div>}
          <button disabled={loading} style={{ padding: "10px 14px", width: 180 }}>
            {loading ? "Saving..." : "Add Service"}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Service list</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Price</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.id}>
                <td style={{ fontWeight: 700 }}>{service.name}</td>
                <td>R{Number(service.price || 0).toFixed(2)}</td>
                <td>{service.description || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
