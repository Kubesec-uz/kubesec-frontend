"use client";

import { Button } from "@kubesec/ui";
import { useEffect, useState } from "react";

/** "Havolani nusxalash": copies the text and says so for two seconds (label and live region). */
export function CopyLinkButton({
  text,
  label,
  copiedLabel,
}: {
  text: string;
  label: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <>
      <Button
        variant="outline"
        className="px-[22px] font-normal"
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => setCopied(true));
        }}
      >
        {copied ? copiedLabel : label}
      </Button>
      <span role="status" className="visually-hidden">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}
