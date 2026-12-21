import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';

export default function TermsPage() {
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
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Working Draft · v1.0</p>
          <h1 className="text-2xl font-bold text-slate-900">Terms of Use</h1>
          <p className="text-xs text-slate-500">Last updated: 21 December 2026</p>
        </div>
        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">1. Educational &amp; Career Guidance</h2>
            <p>Hireable provides career preparation guidance, adaptive skill diagnostics, internal ATS heuristics, and practice interviews. It does not guarantee employment, interviews, or employer ATS outcomes, nor replace accredited certifications.</p>
          </section>
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">2. Truthful Representation</h2>
            <p>Users remain responsible for reviewing and verifying all resume content, extracted job requirements, and AI-assisted edits before applying to employers.</p>
          </section>
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">3. Fair Use</h2>
            <p>Automated abuse, scraping, attempting to bypass authentication, or overloading AI endpoints is prohibited and subject to rate limiting or account suspension.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
