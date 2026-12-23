import type { Metadata } from "next";
import { CardScreen } from "@/components/screens/card";

export const metadata: Metadata = { title: "A card to show someone" };

export default function Page() {
  return <CardScreen />;
}
