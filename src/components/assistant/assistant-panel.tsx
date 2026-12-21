'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Input } from '@/components/ui/primitives';
import { computeProfileCompleteness } from '@shared/scoring';
import type { ChatMessage } from '@shared/types';
import { createId } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';
import { MessageContent } from './message-content';

function getPagePrompts(pathname?: string): string[] {
  if (!pathname) {
    return [
      'What are my top JD gaps?',
      'What should I focus on this week?',
      'Help me answer "Tell me about yourself"',
      'Explain SQL vs NoSQL (Firestore)',
    ];
  }
  if (pathname.startsWith('/jobs')) {
    return [
      'What are my top JD gaps?',
      'How should I explain partial-match skills?',
      'Explain REST HTTP status codes',
    ];
  }
  if (pathname.startsWith('/assessments') || pathname.startsWith('/skills')) {
    return [
      'How are my assessed skills looking?',
      'How do adaptive assessments work?',
      'Explain Big-O time complexity',
    ];
  }
  if (pathname.startsWith('/resume')) {
    return [
      'How should I improve my resume bullets?',
      'How do I explain a project in an interview?',
      'What are my top JD gaps?',
    ];
  }
  if (pathname.startsWith('/prep')) {
    return [
      'What should I focus on this week?',
      'Give me a STAR structure example',
      'Explain ACID properties simply',
    ];
  }
  return [
    'What are my top JD gaps?',
    'What should I focus on this week?',
    'Help me answer "Tell me about yourself"',
    'Explain Big-O time complexity',
  ];
}

export function AssistantPanel({
  currentPage,
  compact = false,
}: {
  currentPage?: string;
  compact?: boolean;
}) {
  const { workspace, systemStatus, updateWorkspace, syncSubcollection, toast } = useApp();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const messages = workspace?.assistantMessages ?? [];
  const quickPrompts = useMemo(() => getPagePrompts(currentPage), [currentPage]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  if (!workspace) return null;

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');
  const dynamicFollowUps =
    lastAssistantMsg?.suggestedNextActions?.length
      ? lastAssistantMsg.suggestedNextActions
      : quickPrompts;

  const sendQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || sending) return;
    setInput('');
    setSending(true);

    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: q,
      groundedIn: [],
      suggestedNextActions: [],
      createdAt: new Date().toISOString(),
    };
    const recentHistory = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    updateWorkspace((p) => ({ ...p, assistantMessages: [...p.assistantMessages, userMsg] }));
    syncSubcollection('assistantMessages', userMsg);

    try {
      const completeness = computeProfileCompleteness(workspace);
      const latestMatch = workspace.matchResults[0];
      const activePlan = workspace.prepPlans[0];
      const contextSummary = {
        fullName: workspace.profile.fullName,
        careerStage: workspace.profile.careerStage,
        targetRoles: workspace.profile.targetRoles,
        skills: workspace.userSkills.map((s) => `${s.skillName} (${s.proficiency})`),
        assessedSkills: workspace.skillEvaluations.slice(0, 6).map((e) => ({
          name: e.skillName,
          score: e.score,
          level: e.estimatedLevel,
        })),
        projectTitles: workspace.projects.map((p) => p.title),
        experienceTitles: workspace.experience.map((e) => `${e.role} at ${e.company}`),
        latestMatch: latestMatch
          ? {
              jdTitle: latestMatch.jdTitle,
              company: latestMatch.company,
              evidenced: latestMatch.summary.evidencedMatch,
              partial: latestMatch.summary.partialMatch,
              gaps: latestMatch.priorityGaps,
            }
          : undefined,
        activePlanTasksRemaining: activePlan
          ? activePlan.tasks.filter((t) => !t.completed).length
          : 0,
        completenessPercent: completeness.percent,
        currentPage,
      };

      const res = await authedFetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          history: recentHistory,
          contextSummary,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Assistant failed');

      const assistantMsg: ChatMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: json.data.reply,
        groundedIn: json.data.groundedIn || [],
        suggestedNextActions: json.data.suggestedNextActions || [],
        createdAt: new Date().toISOString(),
        aiMeta: json.aiMeta,
      };
      updateWorkspace((p) => ({
        ...p,
        assistantMessages: [...p.assistantMessages, assistantMsg],
      }));
      syncSubcollection('assistantMessages', assistantMsg);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Assistant error', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      toast('Could not copy to clipboard.', 'error');
    }
  };

  const handleClear = () => {
    updateWorkspace((p) => ({ ...p, assistantMessages: [] }));
    toast('Conversation cleared.', 'info');
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Status & Actions Bar */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600 shrink-0">
        <span className="flex items-center gap-1.5 font-medium min-w-0 truncate">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">
            {compact
              ? 'Grounded in your profile'
              : `Grounded in ${workspace.userSkills.length} skills, ${workspace.projects.length} projects & ${workspace.skillEvaluations.length} assessments`}
          </span>
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <Badge tone={systemStatus.aiProvider === 'gemini' ? 'blue' : 'neutral'} className="text-[10px]">
            {systemStatus.aiProvider === 'gemini' ? 'Gemini Live' : 'Local AI'}
          </Badge>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear conversation"
              aria-label="Clear conversation"
              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="py-8 text-center space-y-2.5 px-2">
            <div className="h-10 w-10 rounded-2xl bg-slate-900 text-emerald-300 flex items-center justify-center mx-auto shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">Ask any career or CS doubt</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              Ask about your JD gaps, resume bullets, interview answers (STAR), or CS fundamentals like Big-O, SQL vs NoSQL, ACID, and REST APIs.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`group relative max-w-[90%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100/90 text-slate-900 border border-slate-200/80'
              }`}
            >
              <MessageContent content={msg.content} isUser={msg.role === 'user'} />

              {msg.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => handleCopy(msg.id, msg.content)}
                  title="Copy reply"
                  aria-label="Copy reply"
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition absolute top-2 right-2 p-1 rounded-md bg-white/90 border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  {copiedId === msg.id ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              )}
            </div>

            {msg.role === 'assistant' && msg.groundedIn.length > 0 && (
              <div className="flex items-center flex-wrap gap-1 mt-1.5 px-1">
                <span className="text-[10px] text-slate-400">Sources:</span>
                {msg.groundedIn.map((src) => (
                  <Badge key={src} tone="neutral" className="text-[10px] py-0 px-2">
                    {src}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
            Thinking with your profile context…
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Follow-up Prompts + Composer */}
      <div className="p-3.5 border-t border-slate-200 bg-white space-y-2.5 shrink-0">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {dynamicFollowUps.slice(0, compact ? 3 : 4).map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendQuestion(prompt)}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="flex gap-2"
        >
          <Input
            placeholder="Ask a doubt (gaps, resume, STAR, DSA, SQL, REST)…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <Button type="submit" loading={sending} aria-label="Send message">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
