import React from "react";

export default function DataDeletionPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 text-slate-100">
      <h1 className="text-3xl font-bold text-amber-300">Data Deletion Instructions — Gujju Toons</h1>
      <p className="mt-2 text-sm text-slate-400">Updated: December 29, 2026</p>

      <section className="mt-8 space-y-4 text-sm leading-relaxed text-slate-200">
        <p>
          Gujju Toons does not store personal user data from public visitors. If you have connected a Facebook,
          Instagram, or Google account to this app and want all access and associated data removed:
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Go to your Facebook Settings &rarr; Security and Login &rarr; Business Integrations.</li>
          <li>Find <strong>GujjuToons</strong> and click <strong>Remove</strong>.</li>
          <li>
            Alternatively, email{" "}
            <a href="mailto:dhavalpatel0597@gmail.com" className="text-amber-300 underline">
              dhavalpatel0597@gmail.com
            </a>{" "}
            with the subject <strong>&quot;Data Deletion Request&quot;</strong>. We will confirm deletion within 48 hours.
          </li>
        </ol>
      </section>
    </main>
  );
}
