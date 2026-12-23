import type { Metadata } from "next";
import { WordsScreen } from "@/components/screens/words";

export const metadata: Metadata = { title: "Words that matter" };

export default function Page() {
  return <WordsScreen />;
}
