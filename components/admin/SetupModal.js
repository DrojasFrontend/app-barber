"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Store, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SetupModal({ barbershop, ownerId, onClose }) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: barbershop?.name ?? "",
    address: barbershop?.address ?? "",
    phone: barbershop?.phone ?? "",
  });

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError("El nombre es obligatorio."); return; }
    setError(""); setLoading(true);

    if (barbershop) {
      const { error: err } = await supabase
        .from("barbershops")
        .update({ ...form, updated_at: new Date().toISOString() })
        .eq("id", barbershop.id);
      if (err) { setError(err.message); setLoading(false); return; }
    } else {
      const { error: err } = await supabase
        .from("barbershops")
        .insert({ ...form, owner_id: ownerId });
      if (err) { setError(err.message); setLoading(false); return; }
    }

    router.refresh();
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-9 w-9 rounded-xl bg-gradient-gold flex items-center justify-center">
          <Store className="h-4 w-4 text-primary-foreground" />
        </div>
        <div>
          <h2 className="font-display text-xl">{barbershop ? "Editar barbería" : "Configurar barbería"}</h2>
          <p className="text-xs text-muted-foreground">Datos visibles para tus clientes</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Nombre *" value={form.name} onChange={v => set("name", v)} placeholder="Barbería Navaja" />
        <Field label="Dirección" value={form.address} onChange={v => set("address", v)} placeholder="Calle 123, Ciudad" />
        <Field label="Teléfono" value={form.phone} onChange={v => set("phone", v)} placeholder="+1 555 000 0000" />
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="flex-1 border border-border py-3 rounded-xl text-sm text-muted-foreground hover:border-gold hover:text-gold transition">
            Cancelar
          </button>
          <button type="submit" disabled={loading}
            className="flex-1 bg-gradient-gold text-primary-foreground font-medium py-3 rounded-xl text-sm shadow-gold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Guardando..." : "Guardar"}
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
