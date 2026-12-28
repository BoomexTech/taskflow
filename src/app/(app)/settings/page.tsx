import type { Metadata } from "next";
import { getCurrentProfile, requireUser } from "@/lib/auth/session";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getCurrentProfile();

  return (
    <SettingsView userEmail={user.email ?? ""} profile={profile} />
  );
}