"use client";

import { motion } from "framer-motion";
import { Bus, Footprints, Shuffle, Train, Compass, CheckCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { JourneyStep } from "../lib/dijkstra";

function stepIcon(type: JourneyStep["type"]) {
  if (type === "bus") return Bus;
  if (type === "metro") return Train;
  if (type === "walk") return Footprints;
  return Shuffle;
}

function stepAccent(step: JourneyStep) {
  if (step.type === "metro") return step.lineColor ?? "#00e5ff";
  if (step.type === "bus") return "#a855f7";
  return "#00e5ff";
}

export function JourneyAnimation(props: { steps: JourneyStep[] }) {
  const segments = useMemo(() => {
    const cleaned = props.steps.filter((s) => s.type !== "change");
    return cleaned.length > 0 ? cleaned : props.steps;
  }, [props.steps]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (segments.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => {
        const max = segments.length - 1;
        const clamped = Math.min(prev, max);
        return clamped + 1 > max ? 0 : clamped + 1;
      });
    }, 2000); // Slower, more readable speed
    return () => window.clearInterval(interval);
  }, [segments.length]);

  if (segments.length === 0) return null;

  const safeIndex = Math.min(activeIndex, segments.length - 1);
  const travelerLeft =
    segments.length === 1 ? "0%" : `${(safeIndex / (segments.length - 1)) * 100}%`;

  return (
    <div className="rounded-lg border border-card-border bg-background p-5 relative overflow-hidden">
      <div className="flex items-center justify-between gap-3 mb-8 relative z-10">
        <div className="text-xs font-bold tracking-wide text-foreground uppercase flex items-center gap-1.5">
          <Compass className="h-4 w-4 text-primary" />
          Journey Progress Map
        </div>
        <div className="text-[10px] text-text-muted uppercase tracking-wider flex items-center gap-1 font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Simulation
        </div>
      </div>

      <div className="relative mt-8 px-6 pb-2">
        {/* Progress Track Line */}
        <div className="flex items-center gap-2 relative z-10">
          {segments.map((step, idx) => {
            const Icon = stepIcon(step.type);
            const on = idx <= safeIndex;
            const accent = stepAccent(step);
            return (
              <div key={`${idx}-${step.type}-${step.from}-${step.to}`} className="flex flex-1 items-center gap-2">
                {/* Node Stop Bubble */}
                <div 
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card-bg transition-all duration-300 ${
                    on ? "border-primary/50 shadow-sm" : "border-card-border"
                  }`}
                >
                  <Icon className="h-4 w-4 transition duration-300" style={{ color: on ? accent : "var(--text-muted)" }} />
                </div>

                {/* Progress bar line connection */}
                {idx < segments.length - 1 ? (
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-card-border bg-accent">
                    <motion.div
                      initial={false}
                      animate={{ width: on ? "100%" : "0%" }}
                      transition={{ duration: 0.8, ease: "easeInOut" }}
                      className="absolute left-0 top-0 h-full"
                      style={{ 
                        background: `linear-gradient(90deg, ${accent}, ${stepAccent(segments[idx+1]!)})`, 
                        opacity: 0.8
                      }}
                    />
                    <div className="absolute inset-0 border-t border-dashed border-card-border" />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* GPS Radar Traveler Avatar */}
        <motion.div
          initial={false}
          animate={{ left: travelerLeft }}
          transition={{ type: "spring", stiffness: 100, damping: 18 }}
          className="pointer-events-none absolute -top-10"
          style={{ transform: "translateX(-50%)", marginLeft: "18px" }}
        >
          <div className="flex flex-col items-center">
            {/* Passenger tracking popup panel */}
            <div className="flex items-center gap-2 rounded-lg border border-card-border bg-card-bg px-3 py-1.5 shadow-md">
              <div className="relative flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white text-[10px]">
                <CheckCircle className="h-3 w-3" />
              </div>
              <div className="min-w-0 text-[10px] leading-tight">
                <div className="font-bold text-primary uppercase tracking-wider">
                  {segments[safeIndex]?.type === "metro"
                    ? segments[safeIndex]?.line ?? "METRO"
                    : segments[safeIndex]?.type === "bus"
                      ? `BUS ${segments[safeIndex]?.line ?? ""}`
                      : "WALK"}
                </div>
                <div className="text-text-muted mt-0.5 whitespace-nowrap">
                  {segments[safeIndex]?.from
                    ? `${segments[safeIndex]!.from} ➔ ${segments[safeIndex]!.to}`
                    : "ACTIVE TRANSIT"}
                </div>
              </div>
            </div>
            
            {/* Bottom arrow pointing to line */}
            <div className="w-1.5 h-1.5 bg-card-bg border-r border-b border-card-border transform rotate-45 -mt-1" />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

