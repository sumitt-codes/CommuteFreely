"use client";

import { motion } from "framer-motion";
import { Bus, Footprints, Shuffle, Train, HelpCircle } from "lucide-react";
import type { JourneyStep } from "../lib/dijkstra";

function stepIcon(type: JourneyStep["type"]) {
  if (type === "bus") return Bus;
  if (type === "metro") return Train;
  if (type === "walk") return Footprints;
  return Shuffle;
}

function stepTitle(step: JourneyStep) {
  if (step.type === "walk") return "Walk / First-Last Mile";
  if (step.type === "change") return "Transit Transfer Connection";
  if (step.type === "bus") return step.line ? `Board Bus Line ${step.line}` : "Board Local City Bus";
  return step.line ? `Board ${step.line} Metro` : "Board Metro Rapid Transit";
}

function stepSubtitle(step: JourneyStep) {
  const parts: string[] = [];
  if (step.type === "walk" && step.walkingMeters) parts.push(`${step.walkingMeters}m`);
  parts.push(`${step.travelTime} min`);
  if (step.fare > 0) parts.push(`₹${step.fare} Fare`);
  return parts.join(" // ");
}

export function JourneyTimeline(props: { steps: JourneyStep[] }) {
  if (props.steps.length === 0) return null;

  return (
    <div className="rounded-xl border border-card-border bg-card-bg p-5 sm:p-6">
      <h4 className="text-xs font-bold tracking-wider text-text-muted uppercase mb-5 flex items-center gap-2">
        <HelpCircle className="h-4.5 w-4.5 text-primary" />
        Commute Route Timeline
      </h4>

      <div className="relative mt-2 pl-2">
        {/* Timeline vertical track */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 border-l border-dashed border-card-border" />

        <div className="flex flex-col gap-5">
          {props.steps.map((step, idx) => {
            const Icon = stepIcon(step.type);
            
            const accentColor =
              step.type === "metro"
                ? step.lineColor ?? "var(--primary)"
                : step.type === "bus"
                  ? "#a855f7"
                  : step.type === "change"
                    ? "#eab308"
                    : "var(--text-muted)";

            return (
              <motion.div
                key={`${idx}-${step.type}-${step.from}-${step.to}-${step.line ?? ""}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="relative pl-12 sm:pl-14"
              >
                {/* Timeline node icon */}
                <div
                  className="absolute left-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-card-bg border"
                  style={{ borderColor: `${accentColor}50` }}
                >
                  <Icon className="h-4 w-4" style={{ color: accentColor }} />
                </div>

                {/* Step Info Card */}
                <div className="rounded-lg border border-card-border bg-background p-4 hover:border-card-border-hover transition duration-200">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      {/* Step Header */}
                      <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-0.5">
                        Step {idx + 1} // {step.type}
                      </span>
                      <h5 className="text-sm font-bold text-foreground">
                        {stepTitle(step)}
                      </h5>

                      {/* Station connection info */}
                      <div className="mt-1 text-xs text-text-muted">
                        {step.type === "walk" || step.type === "change" ? (
                          <span>{step.hint ?? "Proceed to the next stop"}</span>
                        ) : (
                          <span className="flex items-center gap-1.5">
                            <span className="text-foreground font-medium">{step.from}</span>
                            <span className="text-text-muted">➔</span>
                            <span className="text-foreground font-medium">{step.to}</span>
                          </span>
                        )}
                      </div>

                      {/* Time and cost metadata */}
                      <div className="mt-3 text-[10px] font-mono text-text-muted uppercase tracking-wider">
                        {stepSubtitle(step)}
                      </div>
                    </div>

                    {/* Metro/Bus badge pill */}
                    {!["walk", "change"].includes(step.type) && step.line ? (
                      <div 
                        className="mt-3 sm:mt-0 inline-flex shrink-0 items-center rounded-lg border px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase bg-card-bg"
                        style={{ 
                          borderColor: `${accentColor}30`,
                          color: accentColor
                        }}
                      >
                        <span
                          className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full"
                          style={{ background: accentColor }}
                        />
                        {step.line}
                      </div>
                    ) : null}
                  </div>

                  {/* Station hints/directions details */}
                  {!["walk", "change"].includes(step.type) && step.hint ? (
                    <div className="mt-3 pt-2.5 border-t border-card-border text-[11px] text-text-muted">
                      <span className="font-semibold text-foreground uppercase tracking-wide mr-1">Instructions:</span> {step.hint}
                    </div>
                  ) : null}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
