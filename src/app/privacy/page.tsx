import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#f7f8fa] py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <BrandMark />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Working Draft · v1.0
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
          <p className="text-xs text-slate-500">Last updated: 21 December 2026</p>
        </div>
        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">1. Data You Control</h2>
            <p>Hireable stores only the career profile records, skills, assessments, job descriptions, resumes, and interview transcripts you choose to create. You can export your data as JSON or delete your account at any time from Privacy &amp; Settings.</p>
          </section>
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">2. External Accounts &amp; OAuth</h2>
            <p>Connections to Google, GitHub, LinkedIn, or portfolio URLs use minimal permissions and store connection metadata only. OAuth tokens are never stored in client-readable Firestore documents, and unauthorized scraping is never performed.</p>
          </section>
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">3. Voice &amp; AI Ethics</h2>
            <p>Live HR Voice Coach analyzes only your speech-to-text transcript and objective timing (pace, filler words, ownership phrasing, STAR cues). Hireable never performs facial recognition or infers personality, honesty, or emotion from facial appearance.</p>
          </section>
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">4. Storage Region</h2>
            <p>Primary Cloud Firestore data is configured for <strong>asia-south1 (Mumbai, India)</strong>, encrypted at rest by default, and protected by owner-only security rules.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
