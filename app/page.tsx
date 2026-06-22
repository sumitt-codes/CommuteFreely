"use client";

import { motion, AnimatePresence } from "framer-motion";
import { 
  Building2, 
  Map, 
  Sparkles, 
  Train, 
  ChevronRight,
  Globe,
  Sun,
  Moon,
  ArrowLeft
} from "lucide-react";
import Image from "next/image";
import { useRef, useState, useEffect } from "react";
import { HeroForm, type HeroFormValue } from "../components/HeroForm";
import { RouteResult } from "../components/RouteResult";
import type { JourneyResponse, JourneyStep } from "../lib/dijkstra";
import { demoStopsByCity } from "../lib/routesData";

type CityName = "Bengaluru" | "Delhi" | "Hyderabad";

type CityOption = {
  name: CityName;
  mapPath: string;
  lineLabel: string;
  stationsCount: number;
  activeStatus: string;
};

const cities: readonly CityOption[] = [
  {
    name: "Bengaluru",
    mapPath: "https://bengalurumetro.in/assets/images/metro_map_2025.jpg",
    lineLabel: "Namma Metro Network",
    stationsCount: 66,
    activeStatus: "Operational"
  },
  {
    name: "Delhi",
    mapPath: "https://delhimetrorail.org/images/delhi-metro-rail-map.jpg",
    lineLabel: "DMRC Metro Network",
    stationsCount: 286,
    activeStatus: "Operational"
  },
  {
    name: "Hyderabad",
    mapPath: "https://bharatmetrolocator.com/assets/hyderabad-metro.jpg",
    lineLabel: "Hyderabad Metro Rail",
    stationsCount: 57,
    activeStatus: "Operational"
  },
] as const;

type RequestState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; journey: JourneyResponse; fromLabel: string; toLabel: string };

type PlannerRoute = {
  route_type: string;
  summary: string;
  estimated_time: string;
  estimated_cost: string;
  steps: string[];
};

type PlannerResponse = {
  start_location: string;
  destination: string;
  routes: PlannerRoute[];
};

function extractLeadingNumber(text: string) {
  const match = text.match(/(\d+)/);
  return match ? Number.parseInt(match[1] ?? "0", 10) : 0;
}

function parseTimeToMinutes(text: string) {
  const rangeNumbers = Array.from(text.matchAll(/(\d+)/g)).map((m) => Number.parseInt(m[1] ?? "0", 10));
  if (rangeNumbers.length === 0) return 60;
  return rangeNumbers[0] ?? 60;
}

function parseCostToInr(text: string) {
  const nums = Array.from(text.matchAll(/(\d+)/g)).map((m) => Number.parseInt(m[1] ?? "0", 10));
  if (nums.length === 0) return 100;
  return nums[0] ?? 100;
}

function parseStep(raw: string): JourneyStep {
  const text = raw.trim();
  const lower = text.toLowerCase();

  if (lower.startsWith("walk")) {
    const meters = extractLeadingNumber(text);
    return {
      type: "walk",
      from: "",
      to: "",
      travelTime: Math.max(2, Math.round((meters || 250) / 90)),
      fare: 0,
      walkingMeters: meters || 250,
      hint: text,
    };
  }

  if (lower.includes("metro")) {
    return {
      type: "metro",
      from: "",
      to: "",
      line: "Metro",
      travelTime: 12,
      fare: 25,
      hint: text,
      lineColor: "#6366f1",
    };
  }

  if (lower.includes("bus")) {
    return {
      type: "bus",
      from: "",
      to: "",
      line: "City Bus",
      travelTime: 18,
      fare: 15,
      hint: text,
      lineColor: "#a855f7",
    };
  }

  if (lower.includes("train")) {
    return {
      type: "metro",
      from: "",
      to: "",
      line: "Train",
      travelTime: 40,
      fare: 180,
      hint: text,
      lineColor: "#3b82f6",
    };
  }

  return {
    type: "change",
    from: "",
    to: "",
    travelTime: 8,
    fare: lower.includes("taxi") || lower.includes("cab") || lower.includes("auto") ? 120 : 0,
    hint: text,
  };
}

function plannerToJourney(payload: PlannerResponse): JourneyResponse {
  const fastest = payload.routes[0] ?? {
    route_type: "Fastest",
    summary: "No route summary available.",
    estimated_time: "60 min",
    estimated_cost: "Rs 100",
    steps: [],
  };

  const steps = fastest.steps.map(parseStep);
  const totalWalking = steps.reduce((sum, step) => sum + (step.walkingMeters ?? 0), 0);

  return {
    totalTime: parseTimeToMinutes(fastest.estimated_time),
    totalFare: parseCostToInr(fastest.estimated_cost),
    totalWalking,
    difficulty: steps.length <= 4 ? "Easy" : steps.length <= 6 ? "Moderate" : "Complex",
    explanation: `${fastest.route_type}: ${fastest.summary}`,
    cabComparison: {
      estimatedTime: Math.max(10, Math.round(parseTimeToMinutes(fastest.estimated_time) * 0.65)),
      estimatedFare: Math.max(120, Math.round(parseCostToInr(fastest.estimated_cost) * 1.8)),
      note: "Estimate only; fares vary by demand and traffic.",
    },
    steps,
  };
}

export default function Home() {
  const [selectedCity, setSelectedCity] = useState<CityName | null>(null);
  const [state, setState] = useState<RequestState>({ status: "idle" });
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const selectedCityData = selectedCity ? cities.find((c) => c.name === selectedCity) : null;
  const cityDemoStops = selectedCity ? demoStopsByCity[selectedCity] ?? [] : [];

  // Theme Sync on Mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialTheme = savedTheme ?? (prefersDark ? "dark" : "light");
    setTheme(initialTheme);
  }, []);

  // Theme Sync on Toggle
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  async function plan(value: HeroFormValue) {
    if (!selectedCity) {
      setState({ status: "error", message: "Select a city first to unlock route planning." });
      return;
    }

    setState({ status: "loading" });

    try {
      const response = await fetch("/api/generateRoute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          from: value.fromText,
          to: value.toText,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string; detail?: string }
          | null;
        const base = payload?.error ?? "Unable to generate route right now. Please try again.";
        const detail = payload?.detail ? ` (${payload.detail})` : "";
        const errMsg = `${base}${detail}`;
        setState({ status: "error", message: errMsg });
        return;
      }

      const routePlan = (await response.json()) as PlannerResponse;
      const journey = plannerToJourney(routePlan);
      
      setState({
        status: "success",
        journey,
        fromLabel: value.fromText,
        toLabel: value.toText,
      });
    } catch (e) {
      const msg = "Unable to generate route right now. Please try again.";
      setState({ status: "error", message: msg });
    }
  }

  function selectCity(city: CityName) {
    setSelectedCity(city);
    setState({ status: "idle" });
  }

  function resetCity() {
    setSelectedCity(null);
    setState({ status: "idle" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-x-hidden flex flex-col">
      {/* Navigation Header */}
      <header className="w-full border-b border-card-border bg-card-bg/60 backdrop-blur-md px-6 py-5 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Train className="h-5 w-5" />
            </div>
            <div>
              <span className="font-semibold text-lg tracking-tight text-foreground">TravelBuddy</span>
              <p className="text-[11px] text-text-muted font-medium">Smart City Transit Planner</p>
            </div>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-card-border bg-card-bg hover:bg-accent text-foreground transition cursor-pointer"
            aria-label="Toggle Theme"
          >
            {theme === "light" ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
          </button>
        </div>
      </header>

      {/* Global Dashboard Workspace */}
      <main className="flex-1 w-full flex flex-col justify-center py-8">
        <AnimatePresence mode="wait">
          {selectedCity === null ? (
            /* PANEL A: GLOBAL CITY HUB SELECTION */
            <motion.div
              key="global-city-selection"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="w-full py-8 sm:py-12"
            >
              {/* Hero Section */}
              <div className="text-center max-w-2xl mx-auto mb-16 px-4">
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-4">
                  Effortless City Commuting
                </h1>
                <p className="text-text-muted text-base sm:text-lg leading-relaxed">
                  Compare transit options across major metro networks. Discover optimized timelines and smart connections instantly.
                </p>
              </div>

              {/* City Card Grid */}
              <div className="grid gap-8 md:grid-cols-3 max-w-5xl mx-auto px-6">
                {cities.map((city, idx) => (
                  <motion.button
                    key={city.name}
                    onClick={() => selectCity(city.name)}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08, duration: 0.4 }}
                    whileTap={{ scale: 0.98 }}
                    className="premium-3d-card glass-panel text-left rounded-xl p-6 relative overflow-hidden group cursor-pointer"
                  >
                    <div className="flex flex-col h-full justify-between min-h-[180px]">
                      <div className="flex justify-between items-start">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                          <Train className="h-5 w-5" />
                        </div>
                        <span className="text-[11px] font-mono text-text-muted uppercase tracking-wider">{city.lineLabel}</span>
                      </div>

                      <div className="mt-8">
                        <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-200">{city.name}</h3>
                        <p className="text-xs text-text-muted mt-1">{city.stationsCount} Active Stations</p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-card-border flex items-center justify-between text-xs">
                        <span className="text-emerald-500 font-medium flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {city.activeStatus}
                        </span>
                        <span className="text-text-muted group-hover:text-primary transition-colors duration-200 flex items-center gap-1 font-medium">
                          Explore Planner <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
                        </span>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            /* PANEL B: ACTIVE CITY COCKPIT WORKSPACE */
            <motion.div
              key="workspace-dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-4 px-6 max-w-6xl mx-auto w-full"
            >
              {/* Active Workspace Header Bar */}
              <div className="lg:col-span-12 flex items-center justify-between border-b border-card-border pb-4">
                <div className="flex items-center gap-2.5">
                  <Globe className="h-5 w-5 text-primary" />
                  <h2 className="text-2xl font-bold text-foreground tracking-tight">
                    {selectedCity} Transit Network
                  </h2>
                </div>
                <button
                  onClick={resetCity}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-card-border bg-card-bg hover:bg-accent text-sm font-medium text-foreground transition cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" /> All Cities
                </button>
              </div>

              {/* Left Column: Form Inputs (5/12 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="glass-panel rounded-xl p-6">
                  <HeroForm
                    onPlan={plan}
                    disabled={!selectedCity}
                    selectedCity={selectedCity}
                    demoStops={cityDemoStops}
                  />
                </div>
              </div>

              {/* Right Column: Visualizer or Results (7/12 cols) */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                {state.status === "idle" && selectedCityData && (
                  <div className="glass-panel rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-semibold text-foreground">Network Route Map</span>
                      <span className="text-xs text-text-muted">{selectedCityData.lineLabel}</span>
                    </div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-accent border border-card-border">
                      <Image
                        src={selectedCityData.mapPath}
                        alt={`${selectedCityData.name} metro map`}
                        fill
                        priority
                        sizes="(max-w-7xl) 100vw"
                        className="object-contain dark:opacity-85 transition duration-500"
                      />
                    </div>
                  </div>
                )}

                {state.status === "loading" && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="glass-panel rounded-xl p-12 text-center flex flex-col items-center justify-center gap-4 min-h-[300px]"
                  >
                    <div className="relative flex items-center justify-center">
                      <div className="h-10 w-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                    </div>
                    <div>
                      <h4 className="text-base font-semibold text-foreground">Calculating Routes</h4>
                      <p className="text-sm text-text-muted mt-1">Analyzing paths, times, and fares...</p>
                    </div>
                  </motion.div>
                )}

                {state.status === "error" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="glass-panel rounded-xl p-6 border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900/30 text-red-850 dark:text-red-300"
                  >
                    <h4 className="text-base font-semibold">Routing Error</h4>
                    <p className="text-sm text-red-600 dark:text-red-400 mt-1 leading-relaxed">{state.message}</p>
                  </motion.div>
                )}

                {state.status === "success" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="w-full flex flex-col gap-6"
                  >
                    <RouteResult
                      fromLabel={state.fromLabel}
                      toLabel={state.toLabel}
                      journey={state.journey}
                    />

                    {/* Option to toggle viewing network map */}
                    <details className="glass-panel rounded-xl p-4 cursor-pointer group">
                      <summary className="text-sm font-medium text-foreground flex items-center justify-between select-none">
                        <span>View Network Map</span>
                        <span className="text-xs text-text-muted group-open:rotate-180 transition-transform duration-200">▼</span>
                      </summary>
                      {selectedCityData && (
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-accent mt-4 border border-card-border">
                          <Image
                            src={selectedCityData.mapPath}
                            alt={`${selectedCityData.name} metro map`}
                            fill
                            sizes="(max-w-7xl) 100vw"
                            className="object-contain dark:opacity-85 transition duration-500"
                          />
                        </div>
                      )}
                    </details>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-card-border bg-card-bg/20 py-6 px-6 text-center text-xs text-text-muted mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>© {new Date().getFullYear()} TravelBuddy. All rights reserved.</span>
          <div className="flex gap-4">
            <span>Fast</span>
            <span>•</span>
            <span>Sleek</span>
            <span>•</span>
            <span>Minimal</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
