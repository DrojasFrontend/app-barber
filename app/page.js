import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import HomePage from "@/components/HomePage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  return (
    <AppShell user={user} profile={profile}>
      <HomePage userType={profile?.user_type ?? "cliente"} />
    </AppShell>
  );
}
