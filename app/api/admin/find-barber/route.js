import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdmin } from "@supabase/supabase-js";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");

  if (!email) return NextResponse.json({ error: "Email requerido" }, { status: 400 });

  // Verificar que el solicitante es admin
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { data: callerProfile } = await supabase
    .from("profiles").select("user_type").eq("id", user.id).single();
  if (callerProfile?.user_type !== "admin")
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  // Usar service role para buscar por email en auth.users
  const adminClient = createAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data: authList } = await adminClient.auth.admin.listUsers();
  const authUser = authList?.users?.find(u => u.email === email);

  if (!authUser) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

  const { data: profile } = await adminClient
    .from("profiles")
    .select("id, first_name, last_name, user_type")
    .eq("id", authUser.id)
    .single();

  if (!profile || profile.user_type !== "barbero")
    return NextResponse.json({ error: "El usuario existe pero no es barbero" }, { status: 404 });

  return NextResponse.json({ profile });
}
