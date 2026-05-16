"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Se monta en la pantalla "Esperando activación".
// Cuando el admin agrega al barbero al equipo (INSERT en barbers),
// refresca el layout automáticamente → el barbero accede sin recargar manualmente.
export default function BarberPendingWatcher({ userId }) {
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`barber-activation-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "barbers", filter: `user_id=eq.${userId}` },
        () => {
          // El admin nos acaba de agregar al equipo → refrescar layout
          router.refresh();
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  return null; // componente invisible
}
