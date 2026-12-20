import { useRef, useState } from "react";
import "./Shell.css";

export function Shell({ text }: { text: string }) {
  const code = useRef<HTMLElement>(null);
  const [status, setStatus] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      window.getSelection()?.selectAllChildren(code.current!);
      setStatus("Selected");
    }
    setTimeout(() => setStatus("Copy"), 2200);
  }
  return (
    <div className="shell" data-slot="command-block">
      <button data-slot="copy-button" onClick={copy}>
        {status}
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
      <span role="status">
        {status === "Selected" ? "Use your device’s copy command." : ""}
      </span>
    </div>
  );
}
