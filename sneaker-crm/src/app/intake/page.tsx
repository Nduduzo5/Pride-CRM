"use client";

import { supabase, BUCKET } from "@/lib/supabase";
import { makeJobCode } from "@/lib/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type Service = {
  id: string;
  name: string;
  price: number;
};

type SneakerServiceDraft = {
  service_id: string | null;
  service_name: string;
  price: string;
};

type SneakerDraft = {
  brand: string;
  model: string;
  color: string;
  size: string;
  condition_notes: string;
  services: SneakerServiceDraft[];
  photos: File[];
};

const MAX_PHOTOS_PER_SNEAKER = 4;

function emptyServiceDraft(): SneakerServiceDraft {
  return { service_id: null, service_name: "", price: "0" };
}

function emptySneakerDraft(): SneakerDraft {
  return { brand: "", model: "", color: "", size: "", condition_notes: "", services: [emptyServiceDraft()], photos: [] };
}

export default function IntakePage() {
  const router = useRouter();
  const sp = useSearchParams();
  const prefillPhone = sp.get("phone") || "";

  const [phone, setPhone] = useState(prefillPhone);
  const [fullName, setFullName] = useState("");
  const [expectedAt, setExpectedAt] = useState("");

  const [services, setServices] = useState<Service[]>([]);
  const [sneakers, setSneakers] = useState<SneakerDraft[]>([emptySneakerDraft()]);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const jobCode = useMemo(() => makeJobCode(), []);

  const calculatedTotal = useMemo(
    () =>
      sneakers.reduce(
        (sum, sneaker) =>
          sum + sneaker.services.reduce((serviceSum, item) => serviceSum + Number(item.price || 0), 0),
        0,
      ),
    [sneakers],
  );

  useEffect(() => {
    async function loadServices() {
      const { data } = await supabase.from("services").select("id,name,price").order("name", { ascending: true });
      if (data) setServices(data);
    }

    loadServices();
  }, []);

  function updateSneaker(i: number, patch: Partial<SneakerDraft>) {
    setSneakers((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }

  function addSneaker() {
    setSneakers((prev) => [...prev, emptySneakerDraft()]);
  }

  function updateServiceLine(sneakerIndex: number, lineIndex: number, patch: Partial<SneakerServiceDraft>) {
    setSneakers((prev) =>
      prev.map((s, idx) => {
        if (idx !== sneakerIndex) return s;
        return {
          ...s,
          services: s.services.map((line, lIdx) => (lIdx === lineIndex ? { ...line, ...patch } : line)),
        };
      }),
    );
  }

  function addServiceLine(sneakerIndex: number) {
    setSneakers((prev) =>
      prev.map((s, idx) =>
        idx === sneakerIndex
          ? {
              ...s,
              services: [...s.services, emptyServiceDraft()],
            }
          : s,
      ),
    );
  }

  function onPickService(sneakerIndex: number, lineIndex: number, serviceId: string) {
    if (!serviceId) {
      updateServiceLine(sneakerIndex, lineIndex, { service_id: null, service_name: "", price: "0" });
      return;
    }

    const selected = services.find((x) => x.id === serviceId);
    if (!selected) return;

    updateServiceLine(sneakerIndex, lineIndex, {
      service_id: selected.id,
      service_name: selected.name,
      price: String(Number(selected.price || 0)),
    });
  }

  function onPhotoChange(index: number, files: FileList | null) {
    const nextFiles = Array.from(files || []).slice(0, MAX_PHOTOS_PER_SNEAKER);
    updateSneaker(index, { photos: nextFiles });
  }

  async function ensureCustomer() {
    const { data: existing } = await supabase.from("customers").select("*").eq("phone", phone.trim()).maybeSingle();
    if (existing) return existing;

    const { data: created, error } = await supabase
      .from("customers")
      .insert({ phone: phone.trim(), full_name: fullName.trim() || phone.trim() })
      .select("*")
      .single();

    if (error) throw error;
    return created;
  }

  async function uploadPhotos(sneakerId: string, files: File[]) {
    const urls: string[] = [];
    for (const file of files.slice(0, MAX_PHOTOS_PER_SNEAKER)) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${sneakerId}/${crypto.randomUUID()}.${ext}`;

      const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw error;

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  async function onSubmit() {
    setLoading(true);
    setErr(null);
    try {
      if (!phone.trim()) throw new Error("Phone is required.");
      if (!fullName.trim()) throw new Error("Full name is required.");

      const customer = await ensureCustomer();

      const { data: job, error: jobErr } = await supabase
        .from("jobs")
        .insert({
          job_code: jobCode,
          customer_id: customer.id,
          expected_at: expectedAt ? new Date(expectedAt).toISOString() : null,
          total_amount: calculatedTotal,
          status: "RECEIVED",
        })
        .select("*")
        .single();

      if (jobErr) throw jobErr;

      for (const s of sneakers) {
        const cleaningTypeText = s.services
          .map((line) => line.service_name.trim())
          .filter(Boolean)
          .join(", ");

        const { data: sneaker, error: sErr } = await supabase
          .from("sneakers")
          .insert({
            job_id: job.id,
            brand: s.brand || null,
            model: s.model || null,
            color: s.color || null,
            size: s.size || null,
            condition_notes: s.condition_notes || null,
            cleaning_type: cleaningTypeText || null,
          })
          .select("*")
          .single();

        if (sErr) throw sErr;

        const validLines = s.services
          .map((line) => ({
            service_id: line.service_id,
            service_name: line.service_name.trim(),
            price: Number(line.price || 0),
          }))
          .filter((line) => line.service_name && line.price >= 0);

        if (validLines.length) {
          const { error: serviceErr } = await supabase.from("sneaker_services").insert(
            validLines.map((line) => ({
              sneaker_id: sneaker.id,
              service_id: line.service_id,
              service_name: line.service_name,
              price: line.price,
            })),
          );

          if (serviceErr) throw serviceErr;
        }

        if (s.photos.length) {
          const urls = await uploadPhotos(sneaker.id, s.photos);
          const rows = urls.map((url) => ({ sneaker_id: sneaker.id, url }));
          const { error: pErr } = await supabase.from("sneaker_photos").insert(rows);
          if (pErr) throw pErr;
        }
      }

      router.push(`/jobs/${job.id}`);
      router.refresh();
    } catch (e: any) {
      setErr(e.message || "Failed to create intake.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid">
      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>New Intake</h2>
          <div className="badge">Job Code: {jobCode}</div>
        </div>

        <div className="grid2" style={{ marginTop: 12 }}>
          <div>
            <div>Customer Full Name</div>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} style={{ padding: 10, width: "100%" }} />
          </div>
          <div>
            <div>Phone</div>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} style={{ padding: 10, width: "100%" }} />
          </div>
        </div>

        <div className="grid2" style={{ marginTop: 12 }}>
          <div>
            <div>Expected Collection Date/Time</div>
            <input type="datetime-local" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} style={{ padding: 10, width: "100%" }} />
          </div>
          <div>
            <div>Total Amount (ZAR)</div>
            <input value={calculatedTotal.toFixed(2)} readOnly style={{ padding: 10, width: "100%", background: "#f8f8f8" }} />
          </div>
        </div>
      </div>

      {sneakers.map((s, i) => (
        <div className="card" key={i}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h3 style={{ margin: 0 }}>Sneaker #{i + 1}</h3>
            <span className="badge">Photos: {s.photos.length}/{MAX_PHOTOS_PER_SNEAKER}</span>
          </div>

          <div className="grid2" style={{ marginTop: 12 }}>
            <div>
              <div>Brand</div>
              <input value={s.brand} onChange={(e) => updateSneaker(i, { brand: e.target.value })} style={{ padding: 10, width: "100%" }} />
            </div>
            <div>
              <div>Model</div>
              <input value={s.model} onChange={(e) => updateSneaker(i, { model: e.target.value })} style={{ padding: 10, width: "100%" }} />
            </div>
          </div>

          <div className="grid2" style={{ marginTop: 12 }}>
            <div>
              <div>Color</div>
              <input value={s.color} onChange={(e) => updateSneaker(i, { color: e.target.value })} style={{ padding: 10, width: "100%" }} />
            </div>
            <div>
              <div>Size</div>
              <input value={s.size} onChange={(e) => updateSneaker(i, { size: e.target.value })} style={{ padding: 10, width: "100%" }} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Services for this sneaker</div>
            {s.services.map((line, lineIndex) => (
              <div className="grid2" style={{ marginTop: 8 }} key={lineIndex}>
                <div>
                  <div>Select in-house service</div>
                  <select
                    value={line.service_id || ""}
                    onChange={(e) => onPickService(i, lineIndex, e.target.value)}
                    style={{ padding: 10, width: "100%" }}
                  >
                    <option value="">Custom / type below</option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name} (R{Number(service.price || 0).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div>Service price (ZAR)</div>
                  <input
                    value={line.price}
                    onChange={(e) => updateServiceLine(i, lineIndex, { price: e.target.value })}
                    style={{ padding: 10, width: "100%" }}
                  />
                </div>

                <div>
                  <div>Service name</div>
                  <input
                    value={line.service_name}
                    onChange={(e) => updateServiceLine(i, lineIndex, { service_name: e.target.value, service_id: null })}
                    style={{ padding: 10, width: "100%" }}
                    placeholder="E.g. Deep Clean"
                  />
                </div>
              </div>
            ))}

            <button onClick={() => addServiceLine(i)} style={{ marginTop: 8, padding: "10px 14px" }}>
              + Add another service to this sneaker
            </button>
          </div>

          <div style={{ marginTop: 12 }}>
            <div>Photos (max {MAX_PHOTOS_PER_SNEAKER} per sneaker)</div>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => onPhotoChange(i, e.target.files)}
              style={{ padding: 10, width: "100%" }}
            />
          </div>

          <div style={{ marginTop: 12 }}>
            <div>Condition Notes</div>
            <input value={s.condition_notes} onChange={(e) => updateSneaker(i, { condition_notes: e.target.value })} style={{ padding: 10, width: "100%" }} />
          </div>
        </div>
      ))}

      <div className="row">
        <button onClick={addSneaker} style={{ padding: "10px 14px" }}>
          + Add another sneaker
        </button>
        <div style={{ flex: 1 }} />
        {err && <div style={{ color: "crimson" }}>{err}</div>}
        <button disabled={loading} onClick={onSubmit} style={{ padding: "10px 14px", fontWeight: 700 }}>
          {loading ? "Saving..." : "Create Job"}
        </button>
      </div>
    </div>
  );
}
