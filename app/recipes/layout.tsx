import { Navigation } from "@/components/navigation";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function RecipesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <main className="min-h-screen flex flex-col items-center overflow-x-hidden">
      <Navigation />
      <div className="w-full flex-1">{children}</div>
    </main>
  );
}
