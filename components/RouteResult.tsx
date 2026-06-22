"use client";

import { motion } from "framer-motion";
import { ChevronDown, DollarSign, Footprints, Timer, Car, TrendingDown, Info, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import type { JourneyResponse } from "../lib/dijkstra";
import { JourneyAnimation } from "./JourneyAnimation";
import { JourneyTimeline } from "./JourneyTimeline";

function formatWalking(meters: number) {
  if (meters < 1000) return `${meters}m`;
  const km = meters / 1000;
  return `${km.toFixed(1)}km`;
}

function walkingLoadLabel(meters: number) {
  if (meters <= 600) return "Light load";
  if (meters <= 1100) return "Moderate load";
  return "Heavy load";
}

export function RouteResult(props: {
  fromLabel: string;
  toLabel: string;
  journey: JourneyResponse;
}) {
  const [showWhy, setShowWhy] = useState(false);
  const [showFlow, setShowFlow] = useState(false);

  const summary = useMemo(() => {
    return {
      title: `${props.fromLabel} ➔ ${props.toLabel}`,
      walkLabel: walkingLoadLabel(props.journey.totalWalking),
    };
  }, [props.fromLabel, props.toLabel, props.journey]);

  // Cab comparisons
  const cabServices = useMemo(() => {
    const baseFare = props.journey.cabComparison.estimatedFare;
    const baseTime = props.journey.cabComparison.estimatedTime;
    return [
      { name: "Uber Go", fare: baseFare, time: baseTime, surge: "1.0x" },
      { name: "Ola Cab", fare: Math.round(baseFare * 1.08), time: Math.round(baseTime * 1.05), surge: "1.1x" },
      { name: "BluSmart EV", fare: Math.round(baseFare * 1.15), time: Math.round(baseTime * 1.1), surge: "No Surge" }
    ];
  }, [props.journey.cabComparison]);

  const costSavings = useMemo(() => {
    const cabAvg = Math.round((cabServices[0]!.fare + cabServices[1]!.fare + cabServices[2]!.fare) / 3);
    const savings = cabAvg - props.journey.totalFare;
    return savings > 0 ? savings : 0;
  }, [cabServices, props.journey.totalFare]);

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Route Info HUD */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-xl border border-card-border bg-card-bg p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5">
          {/* Header row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-card-border pb-4">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">Route Overview</span>
              <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                {summary.title}
              </h3>
            </div>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowFlow((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition duration-200 border cursor-pointer ${
                  showFlow 
                    ? "bg-primary text-white border-primary"
                    : "bg-card-bg border-card-border text-foreground hover:bg-accent"
                }`}
              >
                Visual Journey
              </button>
              <button
                type="button"
                onClick={() => setShowWhy((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition duration-200 border flex items-center gap-1.5 cursor-pointer ${
                  showWhy 
                    ? "bg-primary text-white border-primary"
                    : "bg-card-bg border-card-border text-foreground hover:bg-accent"
                }`}
              >
                Compare & Insights
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${showWhy ? "rotate-180" : "rotate-0"}`} />
              </button>
            </div>
          </div>

          {/* Stats HUD Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Stat 1: Time */}
            <div className="bg-background border border-card-border p-4 rounded-lg">
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">Duration</span>
              <div className="flex items-baseline gap-1 text-foreground">
                <span className="text-2xl font-bold tracking-tight text-primary">{props.journey.totalTime}</span>
                <span className="text-[10px] font-medium text-text-muted">MINS</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-text-muted mt-2 font-medium">
                <Timer className="h-3.5 w-3.5" />
                <span>Door-to-door ETA</span>
              </div>
            </div>

            {/* Stat 2: Fare */}
            <div className="bg-background border border-card-border p-4 rounded-lg">
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">Transit Fare</span>
              <div className="flex items-baseline gap-1 text-foreground">
                <span className="text-2xl font-bold tracking-tight text-primary">₹{props.journey.totalFare}</span>
                <span className="text-[10px] font-medium text-text-muted">INR</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 mt-2 font-medium">
                <TrendingDown className="h-3.5 w-3.5" />
                <span>Save ₹{costSavings} vs Cabs</span>
              </div>
            </div>

            {/* Stat 3: Walking */}
            <div className="bg-background border border-card-border p-4 rounded-lg">
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">Walking</span>
              <div className="flex items-baseline gap-1 text-foreground">
                <span className="text-2xl font-bold tracking-tight text-primary">{formatWalking(props.journey.totalWalking)}</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-text-muted mt-2 font-medium">
                <Footprints className="h-3.5 w-3.5" />
                <span>{summary.walkLabel}</span>
              </div>
            </div>

            {/* Stat 4: Difficulty */}
            <div className="bg-background border border-card-border p-4 rounded-lg">
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">Complexity</span>
              <div className="flex items-baseline gap-1 text-foreground">
                <span className={`text-xl font-bold tracking-wide ${
                  props.journey.difficulty === "Easy" ? "text-emerald-600 dark:text-emerald-400" :
                  props.journey.difficulty === "Moderate" ? "text-amber-600 dark:text-amber-400" : "text-rose-600 dark:text-rose-400"
                }`}>
                  {props.journey.difficulty}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-text-muted mt-2 font-medium">
                <span className={`h-1.5 w-1.5 rounded-full ${
                  props.journey.difficulty === "Easy" ? "bg-emerald-500" :
                  props.journey.difficulty === "Moderate" ? "bg-amber-500" : "bg-rose-500"
                }`} />
                <span>{props.journey.steps.filter(s => s.type === "change").length} Transfer(s)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Why this Route & Cab Comparisons dropdown details */}
        {showWhy ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: 0.25 }}
            className="mt-5 border-t border-card-border pt-5 flex flex-col gap-5 overflow-hidden"
          >
            {/* AI Explanation block */}
            <div className="bg-background border border-card-border p-4 rounded-lg">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide mb-2 flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Route Recommendation Details
              </h4>
              <p className="text-xs text-text-muted leading-relaxed">
                {props.journey.explanation}
              </p>
            </div>

            {/* Cab Side-By-Side Comparison Grid */}
            <div>
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                <Car className="h-4 w-4 text-primary" />
                Ride-Hailing Comparison
              </h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {cabServices.map((cab) => (
                  <div key={cab.name} className="bg-background border border-card-border p-3.5 rounded-lg flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-xs text-foreground">{cab.name}</span>
                        <span className="text-[9px] font-semibold bg-accent text-accent-foreground px-1.5 py-0.5 rounded border border-card-border">{cab.surge}</span>
                      </div>
                      <div className="flex justify-between text-xs text-text-muted">
                        <span>ETA:</span>
                        <span className="text-foreground font-medium">{cab.time} Mins</span>
                      </div>
                      <div className="flex justify-between text-xs text-text-muted mt-1">
                        <span>Est. Fare:</span>
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">₹{cab.fare}</span>
                      </div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-card-border flex items-center justify-between text-[10px] text-text-muted">
                      <span>Rate vs Transit:</span>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">
                        +{Math.round((cab.fare / props.journey.totalFare) * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Compare note banner */}
              <div className="mt-3 flex items-start gap-2 text-[11px] text-text-muted bg-accent p-3 rounded-lg border border-card-border">
                <ShieldAlert className="h-4 w-4 text-text-muted shrink-0 mt-0.5" />
                <span>{props.journey.cabComparison.note} Public transit options are consistently cheaper and immune to traffic surge.</span>
              </div>
            </div>
          </motion.div>
        ) : null}

        {/* Journey Flow Animator */}
        {showFlow ? (
          <div className="mt-5 border-t border-card-border pt-5">
            <JourneyAnimation steps={props.journey.steps} />
          </div>
        ) : null}
      </motion.div>

      {/* Timeline Steps Panel */}
      <div className="w-full">
        <JourneyTimeline steps={props.journey.steps} />
      </div>
    </div>
  );
}

