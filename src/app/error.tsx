"use client";

import { ErrorScreen } from "@/components/screens/error-screen";

export default function RootError(props: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <ErrorScreen {...props} />
    </main>
  );
}
