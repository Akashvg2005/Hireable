'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Maximize2, MessageSquareText, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AssistantPanel } from './assistant-panel';
import { openSectionGuide } from './section-guide';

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
              <div className="px-4 py-3 bg-[#141619] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight truncate">Career Assistant</p>
                    <p className="text-[10px] text-white/65 truncate">Ask about your profile, interviews, or skills</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      openSectionGuide();
                    }}
                    title="Show page guide"
                    className="h-7 px-2 rounded-md text-[11px] font-medium text-white/80 hover:text-white hover:bg-white/10 inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>Guide</span>
                  </button>
                  <Link
                    href="/assistant"
                    onClick={() => setOpen(false)}
                    title="Open full page"
                    aria-label="Open full assistant page"
                    className="p-1.5 rounded-md text-white/75 hover:text-white hover:bg-white/10 transition"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close assistant"
                    className="p-1.5 rounded-md text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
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

      {/* Unified Assistant + Page Guide Pill */}
      <div className="fixed bottom-5 right-5 sm:right-6 z-40 h-11 rounded-full bg-[#141619] text-white shadow-lg shadow-[#141619]/15 flex items-center overflow-hidden">
        {!open && (
          <button
            type="button"
            onClick={openSectionGuide}
            title="Show guide for this page"
            aria-label="Show guide for this page"
            className="h-full pl-3.5 pr-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 border-r border-white/15 transition cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Guide</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close Career Assistant' : 'Open Career Assistant'}
          className="h-full px-4 inline-flex items-center gap-2 text-xs font-medium hover:bg-[#26292e] transition cursor-pointer"
        >
          {open ? (
            <>
              <X className="h-4 w-4" />
              <span>Close</span>
            </>
          ) : (
            <>
              <MessageSquareText className="h-4 w-4" />
              <span>Ask a question</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
