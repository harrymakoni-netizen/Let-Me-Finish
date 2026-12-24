import type { Metadata } from "next";
import { ByAge } from "@/components/age";
import { GrownUps } from "@/components/kids/grown-ups";
import { SettingsScreen } from "@/components/screens/settings";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <ByAge child={<GrownUps />}>
      <SettingsScreen />
    </ByAge>
  );
}
