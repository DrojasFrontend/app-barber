"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit2, Trash2, X, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

const EMPTY_FORM = { name: "", description: "", price: "", duration_minutes: "30", is_active: true };

export default function ServiciosPage({ services: initialServices, priceHistory, barberId }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  const [services, setServices] = useState(initialServices);
  const [modal, setModal] = useState(null); // null | "new" | serviceObj
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  function openNew() {
    setForm(EMPTY_FORM);
    setError("");
    setModal("new");
  }

  function openEdit(s) {
    setForm({
      name:             s.name,
      description:      s.description ?? "",
      price:            String(s.price),
      duration_minutes: String(s.duration_minutes ?? s.duration ?? 30),
      is_active:        s.is_active ?? s.active ?? true,
    });
    setError("");
    setModal(s);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError("El nombre es obligatorio."); return; }
    setError("");

    const payload = {
      name:             form.name.trim(),
      description:      form.description.trim() || null,
      price:            parseFloat(form.price) || 0,
      duration_minutes: parseInt(form.duration_minutes) || 30,
      is_active:        form.is_active,
    };

    startTransition(async () => {
      if (modal === "new") {
        const { data, error: err } = await supabase
          .from("services")
          .insert({ ...payload, barber_id: barberId })
          .select()
          .single();
        if (err) { setError(err.message); return; }
        setServices(prev => [...prev, data]);
      } else {
        const { data, error: err } = await supabase
          .from("services")
          .update(payload)
          .eq("id", modal.id)
          .select()
          .single();
        if (err) { setError(err.message); return; }
        setServices(prev => prev.map(s => s.id === modal.id ? data : s));
      }
      setModal(null);
      router.refresh();
    });
  }

  async function handleDelete(id) {
    if (!confirm("¿Eliminar este servicio?")) return;
    startTransition(async () => {
      await supabase.from("services").delete().eq("id", id);
      setServices(prev => prev.filter(s => s.id !== id));
      router.refresh();
    });
  }

  async function toggleActive(s) {
    startTransition(async () => {
      await supabase.from("services").update({ is_active: !s.is_active }).eq("id", s.id);
      setServices(prev => prev.map(x => x.id === s.id ? { ...x, is_active: !x.is_active } : x));
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader
        tag="08"
        title="Servicios y precios"
        subtitle="Gestiona los servicios que ofreces. Agrega, edita o desactiva cuando quieras."
        actions={
          <button onClick={openNew}
            className="flex items-center gap-2 bg-gradient-gold text-primary-foreground px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium shadow-gold hover:opacity-90 transition shrink-0">
            <Plus className="h-4 w-4" /> Nuevo
          </button>
        }
      />

      {/* Lista de servicios */}
      <div className="space-y-3 mb-8">
        {services.length === 0 && (
          <div className="border border-dashed border-border rounded-2xl p-12 text-center text-muted-foreground text-sm">
            Sin servicios aún. Agrega el primero con el botón de arriba.
          </div>
        )}
        {services.map(s => (
          <div key={s.id}
            className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4 hover:border-gold/40 transition">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="font-display text-lg">{s.name}</div>
                {/* Toggle switch activo/inactivo */}
                <button
                  disabled={isPending}
                  onClick={() => toggleActive(s)}
                  aria-label={(s.is_active ?? s.active) ? "Desactivar" : "Activar"}
                  className="flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-40">
                  <div className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${
                    (s.is_active ?? s.active) ? "bg-gold" : "bg-muted-foreground/30"
                  }`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
                      (s.is_active ?? s.active) ? "translate-x-4" : "translate-x-0.5"
                    }`} />
                  </div>
                  <span className={`text-[10px] font-medium ${
                    (s.is_active ?? s.active) ? "text-gold" : "text-muted-foreground"
                  }`}>
                    {(s.is_active ?? s.active) ? "Activo" : "Inactivo"}
                  </span>
                </button>
              </div>
              {s.description && (
                <div className="text-xs text-muted-foreground mt-0.5">{s.description}</div>
              )}
              <div className="text-xs text-muted-foreground mt-1">
                Duración: {s.duration_minutes ?? s.duration} min
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display text-2xl text-gold">${s.price}</div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">precio</div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button onClick={() => openEdit(s)}
                className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:border-gold hover:text-gold transition">
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => handleDelete(s.id)}
                className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:border-destructive hover:text-destructive transition">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Historial de cambios */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="font-display text-lg mb-4">Historial de cambios</div>
        <p className="text-sm text-muted-foreground">Sin cambios recientes.</p>
      </div>

      {/* Modal crear / editar */}
      {modal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-elegant">
            <button onClick={() => setModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition">
              <X className="h-4 w-4" />
            </button>

            <h2 className="font-display text-xl mb-1">
              {modal === "new" ? "Nuevo servicio" : "Editar servicio"}
            </h2>
            <p className="text-xs text-muted-foreground mb-5">
              Los cambios se reflejan al instante para los clientes.
            </p>

            {error && (
              <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <Field label="Nombre *">
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Ej. Corte clásico"
                  className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition" />
              </Field>

              <Field label="Descripción">
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Breve descripción..."
                  rows={2}
                  className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition resize-none" />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Precio ($)">
                  <input type="number" min="0" step="0.5" value={form.price}
                    onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition" />
                </Field>
                <Field label="Duración (min)">
                  <input type="number" min="5" step="5" value={form.duration_minutes}
                    onChange={e => setForm(f => ({ ...f, duration_minutes: e.target.value }))}
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition" />
                </Field>
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                  className={`w-10 h-5 rounded-full transition-colors relative ${form.is_active ? "bg-gold" : "bg-muted-foreground/30"}`}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.is_active ? "translate-x-5" : "translate-x-0.5"}`} />
                </div>
                <span className="text-sm">{form.is_active ? "Activo" : "Inactivo"}</span>
              </label>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModal(null)}
                  className="flex-1 border border-border py-3 rounded-xl text-sm text-muted-foreground hover:border-gold transition">
                  Cancelar
                </button>
                <button type="submit" disabled={isPending}
                  className="flex-1 bg-gradient-gold text-primary-foreground font-medium py-3 rounded-xl text-sm shadow-gold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {isPending ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs tracking-mono uppercase text-muted-foreground block mb-1.5">{label}</label>
      {children}
    </div>
  );
}
