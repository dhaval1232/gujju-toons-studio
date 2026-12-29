import React from "react";

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 text-slate-100">
      <h1 className="text-3xl font-bold text-amber-300">Privacy Policy — Gujju Toons</h1>
      <p className="mt-2 text-sm text-slate-400">Effective Date: December 29, 2026</p>

      <section className="mt-8 space-y-4 text-sm leading-relaxed text-slate-200">
        <p>
          Gujju Toons (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) uses this internal application solely to publish,
          schedule, and review analytics for our own official social media channels on YouTube, Instagram, and Facebook.
        </p>
        <h2 className="pt-2 text-lg font-semibold text-white">Information We Access</h2>
        <p>
          Through official platform APIs (YouTube Data API v3 and Meta Graph API), we access only authorized account
          publishing capabilities and basic performance metrics (views, likes, comments, followers) for our own pages.
        </p>
        <h2 className="pt-2 text-lg font-semibold text-white">Data Usage &amp; Storage</h2>
        <p>
          We do not collect, sell, rent, or share personal data from third-party users or viewers. OAuth tokens and
          credentials are stored securely as encrypted environment secrets.
        </p>
        <h2 className="pt-2 text-lg font-semibold text-white">Data Deletion</h2>
        <p>
          To request deletion of any data or revoke app access, email us at{" "}
          <a href="mailto:dhavalpatel0597@gmail.com" className="text-amber-300 underline">
            dhavalpatel0597@gmail.com
          </a>{" "}
          or remove the app directly from your Meta account under Settings &rarr; Business Integrations.
        </p>
      </section>
    </main>
  );
}
