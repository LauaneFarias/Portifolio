"use client";

import { useState } from "react";
import { site } from "@/lib/site";
import styles from "./contact.module.css";

export function ContactForm() {
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState("");

  return <form className={styles.form} noValidate onInput={() => { setOpened(false); setError(""); }} onSubmit={event => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    const email = form.elements.namedItem("email") as HTMLInputElement;
    const budget = String(new FormData(form).get("budget") ?? "");
    const message = String(new FormData(form).get("message") ?? "").trim();

    if (!name) {
      setError("Please add your name.");
      (form.elements.namedItem("name") as HTMLInputElement).focus();
      return;
    }
    if (!email.value.trim() || email.validity.typeMismatch) {
      setError("Please enter a valid email address.");
      email.focus();
      return;
    }

    setError("");
    const subject = `Project enquiry — ${name}`;
    const body = `Name: ${name}\nEmail: ${email.value.trim()}\nBudget: ${budget || "Not specified"}\n\nProject details:\n${message || "Not provided"}`;
    window.location.href = `mailto:${site.businessEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  }}>
    <div className={styles.formFields}>
      <label>Name
        <input name="name" autoComplete="name" placeholder="Full name" maxLength={100} aria-invalid={Boolean(error && error.includes("name"))} />
      </label>
      <label>Email
        <input name="email" type="email" autoComplete="email" placeholder="you@company.com" maxLength={254} aria-invalid={Boolean(error && error.includes("email"))} />
      </label>
      <label>Budget
        <select name="budget" defaultValue="">
          <option value="" disabled>Select a range</option>
          <option>Under $2,500</option>
          <option>$2,500–$5,000</option>
          <option>$5,000–$10,000</option>
          <option>$10,000+</option>
          <option>Let’s discuss</option>
        </select>
      </label>
      <label>Project details
        <textarea name="message" rows={4} placeholder="What are you building?" maxLength={5000} />
      </label>
      <div className={styles.formBottom}>
        <button type="submit">Send message <span aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></span></button>
        {error && <p role="alert" className={styles.formStatus}>{error}</p>}
        {opened && <p role="status" className={styles.formStatus}>Your email app should open with a draft. If it doesn’t, email <a href={`mailto:${site.businessEmail}`}>{site.businessEmail}</a>.</p>}
      </div>
    </div>
  </form>;
}
