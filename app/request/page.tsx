import { redirect } from "next/navigation";
import { RequestForm, type RequestDefaults } from "@/components/request-form";
import { findPlaceByLabel } from "@/lib/place-index";
import { createClient } from "@/lib/supabase/server";

export default async function RequestPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/request");

  const [{ data: request }, { data: profile }] = await Promise.all([
    supabase.from("requests").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("display_name, org").eq("id", user.id).single(),
  ]);

  const defaults: RequestDefaults = {
    ...(request ?? {}),
    ...(profile ?? {}),
    have_place: findPlaceByLabel(request?.have_label) ?? null,
    want_place: findPlaceByLabel(request?.want_label) ?? null,
  };

  return (
    <div className="px-5 py-14">
      <RequestForm defaults={defaults} isNew={!request} />
    </div>
  );
}
