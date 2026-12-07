"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Save, ArrowLeft, ExternalLink, ChevronLeft, ChevronRight, X, Upload } from "lucide-react";
import Link from "next/link";

interface Villa {
  id: string; name: string; slug: string; description: string; shortDesc: string;
  location: string; bedrooms: number; bathrooms: number; beds: string | null;
  maxGuests: number; amenities: string; beds24PropId: string | null; images: string;
}

export default function EditVillaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [villa, setVilla] = useState<Villa | null>(null);
  const [form, setForm] = useState({ name: "", description: "", shortDesc: "", location: "", bedrooms: "", bathrooms: "", beds: "", maxGuests: "", amenities: "", beds24PropId: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState("");

  useEffect(() => {
    fetch(`/api/admin/villas/${id}`).then(r => r.json()).then((v: Villa) => {
      setVilla(v);
      const amenities = (() => { try { const a = JSON.parse(v.amenities); return Array.isArray(a) ? a.join("\n") : v.amenities; } catch { return v.amenities; } })();
      setForm({
        name: v.name,
        description: v.description,
        shortDesc: v.shortDesc,
        location: v.location,
        bedrooms: String(v.bedrooms),
        bathrooms: String(v.bathrooms),
        beds: v.beds ?? "",
        maxGuests: String(v.maxGuests),
        amenities,
        beds24PropId: v.beds24PropId ?? "",
      });
      try { const imgs = JSON.parse(v.images); setImages(Array.isArray(imgs) ? imgs : []); } catch { setImages([]); }
    });
  }, [id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const amenitiesArr = form.amenities.split("\n").map(s => s.trim()).filter(Boolean);
    const res = await fetch(`/api/admin/villas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        maxGuests: Number(form.maxGuests),
        amenities: JSON.stringify(amenitiesArr),
        beds24PropId: form.beds24PropId.trim() || null,
        images,
      }),
    });
    if (res.ok) {
      setMsg("Saved!");
      setTimeout(() => setMsg(""), 2000);
    } else {
      setMsg("Failed to save");
    }
    setSaving(false);
  }

  function moveImage(i: number, dir: -1 | 1) {
    setImages(prev => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function handleUpload(files: FileList | null) {
    if (!files || !villa) return;
    const added: string[] = [];
    let n = 0;
    for (const file of Array.from(files)) {
      n++;
      setUploading(`Uploading ${n} of ${files.length}…`);
      const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
      const fd = new FormData();
      fd.append("file", file);
      fd.append("filename", `villas/${villa.slug}/${Date.now()}-${safe}`);
      const res = await fetch("/api/upload-blob", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) added.push(data.url);
      else { setUploading(`Upload failed for ${file.name}: ${data.error ?? res.status}`); return; }
    }
    setImages(prev => [...prev, ...added]);
    setUploading(`${added.length} photo${added.length === 1 ? "" : "s"} added. Click Save Changes to publish.`);
  }

  if (!villa) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><p className="text-gray-400">Loading…</p></div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/admin/properties" className="text-gray-400 hover:text-gray-600"><ArrowLeft className="w-5 h-5" /></Link>
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold text-gray-900">{villa.name}</h1>
            <p className="text-gray-400 text-sm">{villa.location}</p>
          </div>
          <a href={`/villas/${villa.slug}`} target="_blank" className="text-sky-500 hover:text-sky-600 flex items-center gap-1 text-sm">
            View <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Basic info */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-bold text-gray-900">Basic Info</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Villa Name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Location</label>
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Bedrooms</label>
                <input type="number" min="1" value={form.bedrooms} onChange={e => setForm(f => ({ ...f, bedrooms: e.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Bathrooms</label>
                <input type="number" min="1" value={form.bathrooms} onChange={e => setForm(f => ({ ...f, bathrooms: e.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Max Guests</label>
                <input type="number" min="1" value={form.maxGuests} onChange={e => setForm(f => ({ ...f, maxGuests: e.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Beds</label>
                <input value={form.beds} onChange={e => setForm(f => ({ ...f, beds: e.target.value }))} placeholder="e.g. 1 double, 2 singles, 1 sofa bed" className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-bold text-gray-900">Description</h2>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Short Description</label>
              <textarea value={form.shortDesc} onChange={e => setForm(f => ({ ...f, shortDesc: e.target.value }))} rows={2} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Full Description</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={8} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>

          {/* Photos */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <div>
              <h2 className="font-bold text-gray-900">Photos ({images.length})</h2>
              <p className="text-xs text-gray-400 mt-1">The first photo is the main one. Google wants at least 8. Use JPG or PNG (iPhone HEIC photos won&apos;t display in most browsers). Click Save Changes after editing.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((url, i) => (
                <div key={url + i} className="relative group rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Photo ${i + 1}`} className="w-full h-28 object-cover" />
                  <span className="absolute top-1 left-1 bg-black/60 text-white text-xs px-1.5 rounded">{i === 0 ? "Main" : i + 1}</span>
                  <button type="button" onClick={() => setImages(prev => prev.filter((_, k) => k !== i))} title="Remove" className="absolute top-1 right-1 bg-white/90 hover:bg-red-100 text-red-600 rounded p-0.5"><X className="w-4 h-4" /></button>
                  <div className="absolute bottom-1 inset-x-1 flex justify-between">
                    <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} title="Move earlier" className="bg-white/90 rounded p-0.5 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                    <button type="button" onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} title="Move later" className="bg-white/90 rounded p-0.5 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <label className="inline-flex items-center gap-2 cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2 rounded-lg text-sm">
                <Upload className="w-4 h-4" /> Add photos
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={e => { handleUpload(e.target.files); e.target.value = ""; }} />
              </label>
              {uploading && <span className="text-sm text-gray-500">{uploading}</span>}
            </div>
          </div>

          {/* Amenities */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-bold text-gray-900">Amenities</h2>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">One amenity per line</label>
              <textarea value={form.amenities} onChange={e => setForm(f => ({ ...f, amenities: e.target.value }))} rows={10} placeholder={"WiFi\nPool\nAir conditioning\nParking"} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>

          {/* Beds24 */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <div>
              <h2 className="font-bold text-gray-900">Beds24 Integration</h2>
              <p className="text-xs text-gray-400 mt-1">When set, the Beds24 booking widget replaces the custom booking form. Required for Google Vacation Rentals.</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Beds24 Property ID</label>
              <input
                value={form.beds24PropId}
                onChange={e => setForm(f => ({ ...f, beds24PropId: e.target.value }))}
                placeholder="e.g. 123456 — found in Beds24 → Properties → Edit"
                className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            {form.beds24PropId.trim() && (
              <a
                href={`https://beds24.com/booking3.php?propid=${form.beds24PropId.trim()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-sky-600 hover:underline"
              >
                Preview widget →
              </a>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button type="submit" disabled={saving} className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50">
              <Save className="w-4 h-4" />{saving ? "Saving…" : "Save Changes"}
            </button>
            {msg && <span className={`text-sm font-medium ${msg === "Saved!" ? "text-green-600" : "text-red-600"}`}>{msg}</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
