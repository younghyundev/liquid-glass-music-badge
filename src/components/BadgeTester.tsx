"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { type BadgeFields, badgePath } from "../badge-url";
import GlassButton from "./GlassButton";

const embedWidth = 920;
const initialFields: BadgeFields = { url: "https://youtu.be/dQw4w9WgXcQ", title: "", artist: "" };
const LINK_ERROR = "Enter a YouTube video link, such as https://youtu.be/dQw4w9WgXcQ.";
const COPY_ERROR = "Couldn't copy. Select the tag below and copy it yourself.";

export default function BadgeTester() {
  const [fields, setFields] = useState(initialFields);
  const [path, setPath] = useState(() => badgePath(initialFields)!);
  const [refreshedAt, setRefreshedAt] = useState(0);
  const [linkError, setLinkError] = useState("");
  const [copyError, setCopyError] = useState("");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const linkInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const pending = badgePath(fields) !== path;
  const snippet = imgTag(path, origin);
  // Asking again for the same badge has to get past the caches; the badge ignores this parameter.
  const previewSrc = refreshedAt ? `${path}&refresh=${refreshedAt}` : path;

  function edit(change: Partial<BadgeFields>) {
    setFields((current) => ({ ...current, ...change }));
    setCopied(false);
    setCopyError("");
    if (change.url !== undefined) setLinkError("");
  }

  /** Shows the badge for the current fields, or explains why it can't. */
  function applyFields(): string | null {
    const next = badgePath(fields);
    if (!next) {
      setLinkError(LINK_ERROR);
      linkInput.current?.focus();
      return null;
    }
    setLinkError("");
    if (next !== path) {
      setPath(next);
      setRefreshedAt(0);
    }
    return next;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applyFields() === path) setRefreshedAt(Date.now());
  }

  async function copySnippet() {
    const next = applyFields();
    if (!next) return;

    try {
      await navigator.clipboard.writeText(imgTag(next, window.location.origin));
      setCopyError("");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
      setCopyError(COPY_ERROR);
    }
  }

  return (
    <div className="shell" aria-labelledby="tester-title">
      <section className="workspace">
        <form className="controls" aria-label="README SVG player tester" noValidate onSubmit={handleSubmit}>
          <p className="eyebrow">README image tester</p>
          <h1 id="tester-title">Generate an embeddable player</h1>
          <p className="copy">
            Paste a YouTube link to preview the static SVG that can be used in a GitHub README with an{" "}
            <code>img</code> tag.
          </p>

          <label htmlFor="youtubeUrl">
            YouTube link
            <input
              ref={linkInput}
              id="youtubeUrl"
              name="youtubeUrl"
              type="text"
              inputMode="url"
              autoComplete="url"
              value={fields.url}
              placeholder="https://youtu.be/..."
              onChange={(event) => edit({ url: event.target.value })}
              aria-invalid={Boolean(linkError)}
              aria-describedby={linkError ? "youtubeUrlError" : undefined}
            />
          </label>
          {linkError && (
            <p id="youtubeUrlError" className="fieldError" role="alert">
              {linkError}
            </p>
          )}

          <div className="row">
            <label htmlFor="titleOverride">
              Title override optional
              <input
                id="titleOverride"
                name="titleOverride"
                type="text"
                value={fields.title}
                placeholder="Birds of a Feather"
                onChange={(event) => edit({ title: event.target.value })}
              />
            </label>
            <label htmlFor="artistOverride">
              Artist override optional
              <input
                id="artistOverride"
                name="artistOverride"
                type="text"
                value={fields.artist}
                placeholder="Billie Eilish"
                onChange={(event) => edit({ artist: event.target.value })}
              />
            </label>
          </div>

          <div className="actions">
            <GlassButton type="submit" variant="primary" width={186} height={50} ariaLabel="Refresh preview">
              Refresh preview
            </GlassButton>
            <GlassButton
              variant="ghost"
              width={170}
              height={50}
              onClick={copySnippet}
              ariaLabel="Copy img tag"
            >
              {copied ? "Copied" : "Copy img tag"}
            </GlassButton>
          </div>

          <p className="formStatus" role="status">
            {copyError || (copied ? "Tag copied." : pending && !linkError ? "Refresh or copy to apply your changes." : "")}
          </p>

          <pre tabIndex={0}>
            {snippet}
          </pre>
        </form>

        <section className="previewPanel" aria-label="Generated SVG preview">
          <img src={previewSrc} alt="Generated README liquid glass music player SVG preview" />
        </section>
      </section>
    </div>
  );
}

function imgTag(path: string, origin: string): string {
  return `<img src="${origin}${path}" alt="Liquid glass music badge" width="${embedWidth}" />`;
}
