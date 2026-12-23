import { useEffect, useRef, useState } from "react";
import { Check, Clipboard } from "lucide-react";
import { useToast } from "@/components/toast/toast-provider";
import "./shell.css";

export function Shell({ text }: { text: string }) {
  const notify = useToast();
  const code = useRef<HTMLElement>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<"Copy" | "Copied" | "Selected">("Copy");

  useEffect(
    () => () => window.clearTimeout(statusTimer.current ?? undefined),
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
      notify("Command copied");
    } catch {
      if (code.current) window.getSelection()?.selectAllChildren(code.current);
      setStatus("Selected");
    }
    window.clearTimeout(statusTimer.current ?? undefined);
    statusTimer.current = window.setTimeout(() => setStatus("Copy"), 1600);
  }
  return (
    <div className="shell" data-slot="command-block">
      <button
        aria-label={
          status === "Copied"
            ? "Copied to clipboard"
            : status === "Selected"
              ? "Command selected"
              : "Copy to clipboard"
        }
        data-slot="copy-button"
        onClick={copy}
        title="Copy to clipboard"
      >
        {status === "Copied" ? (
          <Check aria-hidden="true" size={16} strokeWidth={2} />
        ) : (
          <Clipboard aria-hidden="true" size={16} strokeWidth={1.8} />
        )}
      </button>
      <pre>
        <code ref={code}>
          {text.split(/(#[^\n]*|"[^"]*"|\s+)/).map((token, i) => (
            <span
              key={i}
              className={
                token.startsWith("#")
                  ? "comment"
                  : token.startsWith('"')
                    ? "string"
                    : token.startsWith("-")
                      ? "flag"
                      : /^(python3?|parallax|pipx|uv|git|curl|tar|cd|\.)$/.test(
                            token,
                          )
                        ? "exe"
                        : ""
              }
            >
              {token}
            </span>
          ))}
        </code>
      </pre>
      {/* Always present, so that screen readers notice when its text changes. */}
      <span role="status" aria-live="polite" className="sr-only">
        {status === "Copied"
          ? "Copied to clipboard."
          : status === "Selected"
            ? "Command selected. Use your device’s copy command."
            : ""}
      </span>
    </div>
  );
}
