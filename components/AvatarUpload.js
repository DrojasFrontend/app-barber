"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/**
 * AvatarUpload
 * Props:
 *   userId      — ID del usuario (define la ruta en Storage)
 *   currentUrl  — URL actual del avatar (puede ser null)
 *   initials    — Texto de fallback (ej. "DC")
 *   size        — "sm" | "lg" (lg = perfil, sm = nav)
 *   onUploaded  — callback(newUrl) después de subir con éxito
 *   shape       — "circle" | "square" (default circle)
 */
export default function AvatarUpload({
  userId,
  currentUrl,
  initials = "?",
  size = "lg",
  onUploaded,
  shape = "circle",
}) {
  const supabase      = createClient();
  const router        = useRouter();
  const fileRef       = useRef(null);
  const [url, setUrl] = useState(currentUrl ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const isLg     = size === "lg";
  const isCircle = shape === "circle";
  const dimCls   = isLg ? "h-28 w-28" : "h-9 w-9";
  const roundCls = isCircle ? "rounded-full" : "rounded-xl";
  const textCls  = isLg ? "text-4xl" : "text-xs";

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validación client-side
    if (!file.type.startsWith("image/")) {
      setError("Solo se permiten imágenes.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("La imagen debe pesar menos de 2 MB.");
      return;
    }

    setError("");
    setLoading(true);

    // Siempre el mismo path → sobreescribe el anterior
    const ext  = file.name.split(".").pop().toLowerCase() || "jpg";
    const path = `${userId}/avatar.${ext}`;

    // Subir (upsert para reemplazar si ya existe)
    const { error: upErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (upErr) {
      setError("Error al subir la imagen. Intenta de nuevo.");
      setLoading(false);
      return;
    }

    // URL pública
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    // Añadir timestamp para romper caché del navegador
    const newUrl = `${data.publicUrl}?t=${Date.now()}`;

    // Guardar en profiles.avatar_url
    await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", userId);

    setUrl(newUrl);
    setLoading(false);
    onUploaded?.(newUrl);

    // Refrescar datos del servidor → AppShell recibe el nuevo avatar_url
    router.refresh();

    // Limpiar input para permitir subir el mismo archivo de nuevo
    e.target.value = "";
  }

  return (
    <div className="relative inline-block">
      {/* Avatar */}
      <div className={`${dimCls} ${roundCls} overflow-hidden bg-gradient-gold flex items-center justify-center shrink-0`}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt="Avatar"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`font-display text-primary-foreground ${textCls}`}>
            {initials}
          </span>
        )}
        {loading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-[inherit]">
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          </div>
        )}
      </div>

      {/* Botón cámara */}
      {isLg && (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-card border border-border flex items-center justify-center hover:border-gold hover:text-gold transition disabled:opacity-50 shadow-sm"
          title="Cambiar foto">
          <Camera className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Input oculto */}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />

      {/* Error inline */}
      {error && (
        <div className="absolute top-full left-0 mt-1 w-52 text-[11px] text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2 flex items-start gap-2 z-10">
          <X className="h-3 w-3 mt-0.5 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
