import { Settings as SettingsIcon } from "lucide-react";
import { getSettings } from "@/lib/db";
import { brainStatus } from "@/lib/brain";
import { PageHeader } from "@/components/PageHeader";
import { SettingsClient } from "@/components/settings/SettingsClient";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const settings = getSettings();
  const brain = brainStatus();
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader icon={SettingsIcon} title="Settings" tagline="Tune the voice, your profile, and your privacy." color="var(--color-muted)" />
      <SettingsClient initial={settings} brainOnline={brain.online} model={brain.model} />
    </div>
  );
}
