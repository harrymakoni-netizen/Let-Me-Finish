"use client";

import { ErrorScreen } from "@/components/screens/error-screen";

export default function RootError(props: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="mx-auto w-full max-w-[74rem] px-4 pb-16 sm:px-8">
      <ErrorScreen {...props} />
    </main>
  );
}
