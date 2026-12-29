"use client";

import { Notice } from "@/components/Notice";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Notice title="That did not load">
      <p>The booking service is not responding. Try again in a moment.</p>
      <button type="button" onClick={reset} className="button">
        Try again
      </button>
    </Notice>
  );
}
