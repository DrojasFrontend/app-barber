import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BarberProfilePage from "@/components/cliente/BarberProfilePage";

export default async function Page({ params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  const [{ data: barberData }, { data: ratingData }] = await Promise.all([
    supabase
      .from("barbers")
      .select(`id, barbershop_id, display_name, description, experience_years, instagram, is_active, profiles!barbers_user_id_fkey(first_name, last_name, avatar_url)`)
      .eq("id", id)
      .single(),
    supabase
      .from("barber_ratings")
      .select("avg_rating, total_reviews")
      .eq("barber_id", id)
      .single(),
  ]);

  if (!barberData) notFound();

  const [{ data: dbReviews }, { data: dbServices }] = await Promise.all([
    supabase
      .from("reviews")
      .select(`rating, comment, created_at, profiles!reviews_client_id_fkey(first_name, last_name)`)
      .eq("barber_id", barberData.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("services")
      .select("id, name, duration_minutes, price")
      .eq("barber_id", barberData.id)
      .eq("is_active", true)
      .order("name"),
  ]);

  const barber = {
    id:           barberData.id,
    name:         barberData.display_name || `${barberData.profiles?.first_name ?? ""} ${barberData.profiles?.last_name ?? ""}`.trim(),
    photo:        barberData.profiles?.avatar_url ?? null,
    rating:       ratingData ? Number(ratingData.avg_rating).toFixed(1) : null,
    reviewsCount: ratingData?.total_reviews ?? dbReviews?.length ?? 0,
    experience:   barberData.experience_years ?? 0,
    bio:          barberData.description ?? "",
    instagram:    barberData.instagram ?? "",
  };

  const reviewList = (dbReviews ?? []).map(r => ({
    id:      r.created_at,
    client:  `${r.profiles?.first_name ?? "Cliente"} ${r.profiles?.last_name?.[0] ?? ""}.`,
    rating:  r.rating,
    comment: r.comment ?? "",
    date:    new Date(r.created_at).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" }),
  }));

  const serviceList = (dbServices ?? []).map(s => ({
    id: s.id, name: s.name, duration: s.duration_minutes, price: s.price, active: true,
  }));

  return (
    <AppShell user={user} profile={profile}>
      <BarberProfilePage
        barber={barber}
        reviews={reviewList}
        services={serviceList}
      />
    </AppShell>
  );
}
