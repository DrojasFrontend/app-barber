"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Scissors, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ServiceModal({ service, barberId, onClose }) {
  const router = useRouter();
  const supabase = createClient();
  const isEdit = !!service;
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: service?.name ?? "",
    description: service?.description ?? "",
    duration_minutes: service?.duration_minutes ?? 30,
    price: service?.price ?? 0,
    is_active: service?.is_active ?? true,
  });

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError("El nombre es obligatorio."); return; }
    if (!barberId) { setError("Primero configura tu barbería."); return; }
    setError(""); setLoading(true);

    const payload = {
      ...form,
      price: parseFloat(form.price) || 0,
      duration_minutes: parseInt(form.duration_minutes) || 30,
      barbershop_id: barberId,
    };

    const { error: err } = isEdit
      ? await supabase.from("services").update(payload).eq("id", service.id)
      : await supabase.from("services").insert(payload);

    if (err) { setError(err.message); setLoading(false); return; }
    router.refresh();
    onClose();
  }

  async function handleDelete() {
    if (!confirm("¿Eliminar este servicio?")) return;
    setDeleting(true);
    await supabase.from("services").delete().eq("id", service.id);
    router.refresh();
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-9 w-9 rounded-xl bg-gradient-gold flex items-center justify-center">
          <Scissors className="h-4 w-4 text-primary-foreground" />
        </div>
        <div>
          <h2 className="font-display text-xl">{isEdit ? "Editar servicio" : "Nuevo servicio"}</h2>
          <p className="text-xs text-muted-foreground">{isEdit ? "Modificá los datos del servicio" : "Completá los datos del nuevo servicio"}</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Nombre *" value={form.name} onChange={v => set("name", v)} placeholder="Corte clásico" />
        <Field label="Descripción" value={form.description} onChange={v => set("description", v)} placeholder="Descripción del servicio" />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs tracking-mono uppercase text-muted-foreground block mb-2">Duración (min)</label>
            <input
              type="number" min="5" max="240" step="5"
              value={form.duration_minutes}
              onChange={e => set("duration_minutes", e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition text-foreground"
            />
          </div>
          <div>
            <label className="text-xs tracking-mono uppercase text-muted-foreground block mb-2">Precio ($)</label>
            <input
              type="number" min="0" step="0.01"
              value={form.price}
              onChange={e => set("price", e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition text-foreground"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => set("is_active", !form.is_active)}
            className={`relative w-10 h-5 rounded-full transition-colors ${form.is_active ? "bg-gold" : "bg-muted"}`}
          >
            <div className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform ${form.is_active ? "translate-x-5" : ""}`} />
          </div>
          <span className="text-sm text-muted-foreground">Servicio activo</span>
        </label>

        <div className="flex gap-3 pt-2">
          {isEdit && (
            <button type="button" onClick={handleDelete} disabled={deleting}
              className="p-3 rounded-xl border border-destructive/30 text-destructive hover:bg-destructive/10 transition">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button type="button" onClick={onClose}
            className="flex-1 border border-border py-3 rounded-xl text-sm text-muted-foreground hover:border-gold hover:text-gold transition">
            Cancelar
          </button>
          <button type="submit" disabled={loading}
            className="flex-1 bg-gradient-gold text-primary-foreground font-medium py-3 rounded-xl text-sm shadow-gold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Guardando..." : isEdit ? "Actualizar" : "Crear servicio"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="text-xs tracking-mono uppercase text-muted-foreground block mb-2">{label}</label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition text-foreground placeholder:text-muted-foreground"
      />
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-elegant">
        <button onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition">
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  );
}
