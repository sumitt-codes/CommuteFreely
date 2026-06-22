import type { JourneyResponse, JourneyStep } from "./dijkstra";
import type { CuratedRoutePlan } from "./routesData";

function extractNumber(text: string, fallback: number) {
  const match = text.match(/(\d+(\.\d+)?)/);
  if (!match) return fallback;
  return Math.round(Number(match[1]));
}

function lineColor(label?: string) {
  if (!label) return undefined;
  const normalized = label.toLowerCase();
  if (normalized.includes("green")) return "#22c55e";
  if (normalized.includes("purple")) return "#a855f7";
  if (normalized.includes("blue")) return "#2563eb";
  if (normalized.includes("red")) return "#dc2626";
  return "#5D8AA8";
}

function buildMainSteps(routePlan: CuratedRoutePlan) {
  const mainSteps: JourneyStep[] = [];
  const runningFare = extractNumber(routePlan.fareEstimate, 0);

  for (const leg of routePlan.route) {
    if (leg.type === "bus") {
      mainSteps.push({
        type: "bus",
        from: leg.from,
        to: leg.to,
        line: leg.number ?? leg.line ?? "Bus",
        travelTime: 12,
        fare: 0,
        lineColor: "#4A7C59",
      });
      continue;
    }

    if (leg.type === "metro") {
      mainSteps.push({
        type: "metro",
        from: leg.from,
        to: leg.to,
        line: leg.line ?? "Metro",
        travelTime: 9,
        fare: 0,
        lineColor: lineColor(leg.line),
      });
      continue;
    }

    mainSteps.push({
      type: "walk",
      from: leg.from,
      to: leg.to,
      travelTime: 5,
      fare: 0,
      walkingMeters: 220,
      hint: "Walk segment",
    });
  }

  return { mainSteps, runningFare };
}

function injectTransferSteps(steps: JourneyStep[]) {
  const stitched: JourneyStep[] = [];

  for (let i = 0; i < steps.length; i++) {
    const current = steps[i]!;
    stitched.push(current);
    const next = steps[i + 1];
    if (!next) continue;

    const changedModeOrLine =
      (current.type === "bus" || current.type === "metro") &&
      (next.type === "bus" || next.type === "metro") &&
      (current.type !== next.type || current.line !== next.line);

    if (!changedModeOrLine) continue;

    const transferStop = current.to === next.from ? current.to : next.from;
    stitched.push({
      type: "change",
      from: transferStop,
      to: transferStop,
      travelTime: 3,
      fare: 0,
      walkingMeters: 180,
      hint: `Change at ${transferStop}`,
    });
  }

  return stitched;
}

function difficultyFromChanges(changes: number, walkMeters: number): JourneyResponse["difficulty"] {
  if (changes <= 1 && walkMeters <= 800) return "Easy";
  if (changes <= 2 && walkMeters <= 1300) return "Moderate";
  return "Complex";
}

export function adaptRoutePlanToJourney(routePlan: CuratedRoutePlan): JourneyResponse {
  const { mainSteps, runningFare } = buildMainSteps(routePlan);
  const withTransfers = injectTransferSteps(mainSteps);

  const startStop = withTransfers[0]?.from ?? routePlan.city;
  const endStop = withTransfers[withTransfers.length - 1]?.to ?? routePlan.city;

  const steps: JourneyStep[] = [
    {
      type: "walk",
      from: startStop,
      to: startStop,
      travelTime: 2,
      fare: 0,
      walkingMeters: 140,
      hint: "Walk to boarding point",
    },
    ...withTransfers,
    {
      type: "walk",
      from: endStop,
      to: endStop,
      travelTime: 2,
      fare: 0,
      walkingMeters: 140,
      hint: "Final walk to destination",
    },
  ];

  const totalTime =
    Math.max(steps.reduce((sum, step) => sum + step.travelTime, 0), extractNumber(routePlan.totalTime, 0)) ||
    30;

  const totalFare = Math.max(runningFare, extractNumber(routePlan.fareEstimate, 0));
  const totalWalking = steps.reduce((sum, step) => sum + (step.walkingMeters ?? 0), 0);
  const changes = steps.filter((step) => step.type === "change").length;

  return {
    totalTime,
    totalFare,
    totalWalking,
    difficulty: difficultyFromChanges(changes, totalWalking),
    explanation: `Curated demo route for ${routePlan.city} with estimated ${routePlan.totalTime}, fare ${routePlan.fareEstimate}, transfers ${routePlan.transfers}, and confidence ${routePlan.confidence}.`,
    cabComparison: {
      estimatedTime: Math.max(10, Math.round(totalTime * 0.65)),
      estimatedFare: Math.max(80, Math.round(totalFare * 2.4)),
      note: "Cab estimate varies with traffic and dynamic pricing.",
    },
    steps,
  };
}
