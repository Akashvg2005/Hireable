'use client';

import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Interactive 3D perspective tilt card with dynamic specular sheen.
 */
export function TiltCard3D({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const [hovering, setHovering] = useState(false);

  const sx = useSpring(mx, { stiffness: 180, damping: 22 });
  const sy = useSpring(my, { stiffness: 180, damping: 22 });
  const rotateY = useTransform(sx, [0, 1], [-8, 8]);
  const rotateX = useTransform(sy, [0, 1], [8, -8]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width);
    my.set((e.clientY - rect.top) / rect.height);
  };

  return (
    <div style={{ perspective: '900px' }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => {
          setHovering(false);
          mx.set(0.5);
          my.set(0.5);
        }}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={cn(
          'relative h-full rounded-2xl overflow-hidden transition-shadow duration-300',
          hovering ? 'shadow-xl shadow-slate-900/10' : 'shadow-xs',
          className
        )}
      >
        {/* Subtle hover glow */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 bg-[radial-gradient(circle_at_20%_10%,rgba(59,130,246,0.12),transparent_60%)]"
          style={{ opacity: hovering ? 1 : 0 }}
        />
        <div className="relative h-full">{children}</div>
      </motion.div>
    </div>
  );
}
