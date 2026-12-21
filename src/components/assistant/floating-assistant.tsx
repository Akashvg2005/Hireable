'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Maximize2, MessageSquareText, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AssistantPanel } from './assistant-panel';

export function FloatingAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Don't float over the dedicated full-page assistant screen
  if (pathname === '/assistant') return null;

  return (
    <div className="no-print">
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop on small screens */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/25 sm:hidden"
            />
            <motion.aside
              role="dialog"
              aria-label="Hireable AI Assistant"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="fixed bottom-4 right-4 sm:bottom-20 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[75vh] sm:h-[540px] bg-white rounded-2xl border border-slate-200 shadow-2xl shadow-slate-900/15 flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-7 w-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                    <Sparkles className="h-4 w-4 text-emerald-300" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight truncate">Hireable AI Assistant</p>
                    <p className="text-[10px] text-slate-300 truncate">Ask career, resume, or CS doubts</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href="/assistant"
                    onClick={() => setOpen(false)}
                    title="Open full page"
                    aria-label="Open full assistant page"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close assistant"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0">
                <AssistantPanel currentPage={pathname} compact />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close AI Assistant' : 'Ask AI Assistant'}
        className="fixed bottom-5 right-5 sm:right-6 z-40 h-12 px-4 rounded-full bg-slate-900 text-white shadow-lg shadow-slate-900/20 hover:bg-slate-800 border border-slate-800 flex items-center gap-2 text-xs font-semibold transition cursor-pointer"
      >
        {open ? (
          <>
            <X className="h-4 w-4" />
            <span>Close</span>
          </>
        ) : (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <MessageSquareText className="h-4 w-4" />
            <span>Ask AI</span>
          </>
        )}
      </button>
    </div>
  );
}
