import type { Metadata } from "next";
import { ByAge } from "@/components/age";
import { KidsHome } from "@/components/kids/home";
import { HomeScreen } from "@/components/screens/home";

export const metadata: Metadata = { title: "Home" };

export default function Page() {
  return (
    <ByAge child={<KidsHome />}>
      <HomeScreen />
    </ByAge>
  );
}
