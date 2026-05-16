import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BarberoPerfilPage from "@/components/barbero/PerfilPage";
export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, phone, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.user_type !== "barbero") redirect("/");

  const { data: barber } = await supabase
    .from("barbers")
    .select("id, description, instagram, experience_years")
    .eq("user_id", user.id)
    .single();

  // Ratings desde la vista barber_ratings
  const { data: ratingData } = barber
    ? await supabase
        .from("barber_ratings")
        .select("avg_rating, total_reviews")
        .eq("barber_id", barber.id)
        .single()
    : { data: null };

  return (
    <AppShell user={user} profile={profile}>
      <BarberoPerfilPage
        userId={user.id}
        barberId={barber?.id ?? null}
        profile={profile}
        barberExtra={{
          bio:        barber?.description      ?? "",
          instagram:  barber?.instagram        ?? "",
          experience: barber?.experience_years ?? 0,
          phone:      profile?.phone           ?? "",
        }}
        rating={ratingData?.avg_rating ?? 0}
        reviewsCount={ratingData?.total_reviews ?? 0}
        avatarUrl={profile?.avatar_url ?? null}
      />
    </AppShell>
  );
}
