'use client';

import React from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

const EASE_CALM: [number, number, number, number] = [0.25, 0.1, 0.25, 1];

/**
 * Quiet 2px reading progress rule pinned to the top edge.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-[#141619] pointer-events-none"
    />
  );
}

/**
 * Understated editorial reveal — calm fade and subtle lift on scroll.
 */
export function ScrollReveal({
  children,
  delay = 0,
  y = 14,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.5, delay, ease: EASE_CALM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
