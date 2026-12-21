'use client';

import React from 'react';
import { Card, PageHeader } from '@/components/ui/primitives';
import { AssistantPanel } from '@/components/assistant/assistant-panel';

export default function AssistantPage() {
  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <PageHeader
        eyebrow="AI Career & Doubt Assistant"
        title="Grounded guidance for your career & CS doubts"
        description="Ask about your JD gaps, skills, assessments, resume bullets, interview structure (STAR), or CS fundamentals — every personal answer cites your real Hireable records."
      />

      <Card className="h-[600px] overflow-hidden flex flex-col">
        <AssistantPanel currentPage="/assistant" />
      </Card>
    </div>
  );
}
