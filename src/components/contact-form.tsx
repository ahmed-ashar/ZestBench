"use client";

import { Check, Mail, Send } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/ui";

const topics = [
  "General question",
  "Bug report",
  "Feature request",
  "Accessibility issue",
  "Partnership",
] as const;

export function ContactForm() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<(typeof topics)[number]>("General question");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill in your name, email, and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("That email address does not look valid.");
      return;
    }
    const subject = `[${topic}] Message from ${name.trim()}`;
    const body = `${message.trim()}\n\n— ${name.trim()}\n${email.trim()}`;
    const mailto = `mailto:hello@zestbench.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
    window.location.href = mailto;
    toast("Your email app should open with the message ready to send.");
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[14px] font-extrabold">Send a message</p>
          <p className="mt-0.5 text-[11px] text-muted">This opens your email app — no form data is stored here.</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <Mail className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="field-label">Name</span>
          <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" autoComplete="name" />
        </label>
        <label className="space-y-1.5">
          <span className="field-label">Email</span>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
      </div>

      <label className="mt-3 block space-y-1.5">
        <span className="field-label">Topic</span>
        <select className="select" value={topic} onChange={(event) => setTopic(event.target.value as (typeof topics)[number])}>
          {topics.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-3 block space-y-1.5">
        <span className="field-label">Message</span>
        <textarea
          className="input min-h-[130px] resize-y"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Tell us what you are trying to do, what happened, and which browser you are using."
        />
      </label>

      {error ? <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-[11px] text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p> : null}
      {sent && !error ? (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <Check className="h-3.5 w-3.5" /> Email draft opened. Send it when you are ready.
        </p>
      ) : null}

      <button type="submit" className="btn btn-primary mt-4 w-full">
        <Send className="h-4 w-4" /> Open email draft
      </button>
      <p className="mt-2 text-center text-[9.5px] text-muted">
        Prefer to write directly?{" "}
        <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
          hello@zestbench.com
        </a>
      </p>
    </form>
  );
}
