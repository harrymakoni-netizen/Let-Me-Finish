import type { Metadata } from "next";
import { ByAge } from "@/components/age";
import { KidsHelp } from "@/components/kids/help";
import { SupportScreen } from "@/components/screens/support";

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return (
    <ByAge child={<KidsHelp />}>
      <SupportScreen />
    </ByAge>
  );
}
