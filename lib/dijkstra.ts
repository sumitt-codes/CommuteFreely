import {
  buildAdjacencyList,
  knownStops,
  metroLineStations,
  transportEdges,
  type TransportEdge,
  type TransportType,
} from "./transportData";

export type RouteMode =
  | "smart"
  | "metro"
  | "bus"
  | "fastest"
  | "cheapest"
  | "least_changes";

export type JourneyStepType = TransportType | "walk" | "change";

export type JourneyStep = {
  type: JourneyStepType;
  from: string;
  to: string;
  line?: string;
  travelTime: number;
  fare: number;
  walkingMeters?: number;
  hint?: string;
  lineColor?: string;
};

export type CabComparison = {
  estimatedTime: number;
  estimatedFare: number;
  note: string;
};

export type JourneyResponse = {
  totalTime: number;
  totalFare: number;
  totalWalking: number;
  difficulty: "Easy" | "Moderate" | "Complex";
  explanation: string;
  cabComparison: CabComparison;
  steps: JourneyStep[];
};

type StateKey = string;

type State = {
  node: string;
  prevLine: string | null;
  prevType: TransportType | null;
};

type Prev = {
  prevKey: StateKey | null;
  viaEdge: TransportEdge | null;
};

function normalizeText(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\u2019']/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");
}

export function resolveStopName(input: string) {
  const normalized = normalizeText(input);
  if (!normalized) return null;
  const exact = knownStops.find((s) => normalizeText(s) === normalized);
  if (exact) return exact;
  const contains = knownStops.find((s) => normalizeText(s).includes(normalized));
  if (contains) return contains;
  return null;
}

function stateKey(state: State): StateKey {
  return `${state.node}||${state.prevType ?? ""}||${state.prevLine ?? ""}`;
}

class MinHeap<T> {
  private heap: { key: number; value: T }[] = [];

  push(key: number, value: T) {
    this.heap.push({ key, value });
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): T | null {
    if (this.heap.length === 0) return null;
    const top = this.heap[0]!;
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }
    return top.value;
  }

  get size() {
    return this.heap.length;
  }

  private bubbleUp(index: number) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.heap[parent]!.key <= this.heap[index]!.key) break;
      [this.heap[parent], this.heap[index]] = [this.heap[index]!, this.heap[parent]!];
      index = parent;
    }
  }

  private bubbleDown(index: number) {
    const n = this.heap.length;
    while (true) {
      const left = index * 2 + 1;
      const right = index * 2 + 2;
      let smallest = index;
      if (left < n && this.heap[left]!.key < this.heap[smallest]!.key) smallest = left;
      if (right < n && this.heap[right]!.key < this.heap[smallest]!.key) smallest = right;
      if (smallest === index) break;
      [this.heap[smallest], this.heap[index]] = [this.heap[index]!, this.heap[smallest]!];
      index = smallest;
    }
  }
}

function lineColor(line?: string) {
  if (!line) return undefined;
  const normalized = line.toLowerCase();
  if (normalized.includes("green")) return "#22c55e";
  if (normalized.includes("purple")) return "#a855f7";
  if (normalized.includes("401b")) return "#16a34a";
  return "#64748b";
}

function directionHint(edge: TransportEdge) {
  if (edge.type !== "metro") return undefined;
  const lineId = edge.line.toLowerCase().includes("green")
    ? ("green" as const)
    : edge.line.toLowerCase().includes("purple")
      ? ("purple" as const)
      : null;
  if (!lineId) return undefined;
  const stations = metroLineStations[lineId];
  const fromIndex = stations.indexOf(edge.from);
  const toIndex = stations.indexOf(edge.to);
  if (fromIndex === -1 || toIndex === -1) return undefined;
  const terminal = toIndex > fromIndex ? stations[stations.length - 1] : stations[0];
  return `Toward ${terminal}`;
}

function changePenalty(prev: State, edge: TransportEdge) {
  if (!prev.prevType || !prev.prevLine) return 0;
  const typeChange = prev.prevType !== edge.type ? 1 : 0;
  const lineChange = prev.prevLine !== edge.line ? 1 : 0;
  return typeChange + lineChange;
}

function allowedEdge(edge: TransportEdge, mode: RouteMode) {
  if (mode === "metro") return edge.type === "metro";
  if (mode === "bus") return edge.type === "bus";
  return true;
}

function edgeWeight(prev: State, edge: TransportEdge, mode: RouteMode) {
  const changes = changePenalty(prev, edge);
  if (mode === "least_changes") return changes * 1000 + edge.travelTime + edge.fare * 0.1;
  if (mode === "cheapest") return edge.fare * 4 + edge.travelTime * 0.25 + changes * 6;
  if (mode === "fastest") return edge.travelTime + edge.fare * 0.2 + changes * 8;
  if (mode === "metro") return edge.travelTime + edge.fare * 0.4 + changes * 6;
  if (mode === "bus") return edge.travelTime + edge.fare * 0.4 + changes * 6;
  return edge.travelTime + edge.fare * 0.9 + changes * 7;
}

function dijkstraRoute(from: string, to: string, mode: RouteMode) {
  const adjacency = buildAdjacencyList(transportEdges);
  const dist = new Map<StateKey, number>();
  const prev = new Map<StateKey, Prev>();
  const heap = new MinHeap<State>();

  const start: State = { node: from, prevLine: null, prevType: null };
  const startKey = stateKey(start);
  dist.set(startKey, 0);
  prev.set(startKey, { prevKey: null, viaEdge: null });
  heap.push(0, start);

  let bestEndKey: StateKey | null = null;
  let bestEndDist = Number.POSITIVE_INFINITY;

  while (heap.size > 0) {
    const current = heap.pop();
    if (!current) break;
    const currentKey = stateKey(current);
    const currentDist = dist.get(currentKey);
    if (currentDist === undefined) continue;
    if (currentDist >= bestEndDist) continue;
    if (current.node === to) {
      bestEndKey = currentKey;
      bestEndDist = currentDist;
      continue;
    }

    const edges = adjacency.get(current.node) ?? [];
    for (const edge of edges) {
      if (!allowedEdge(edge, mode)) continue;
      const next: State = { node: edge.to, prevLine: edge.line, prevType: edge.type };
      const nextKey = stateKey(next);
      const nextDist = currentDist + edgeWeight(current, edge, mode);
      const known = dist.get(nextKey);
      if (known === undefined || nextDist < known) {
        dist.set(nextKey, nextDist);
        prev.set(nextKey, { prevKey: currentKey, viaEdge: edge });
        heap.push(nextDist, next);
      }
    }
  }

  if (!bestEndKey) return null;
  const pathEdges: TransportEdge[] = [];
  let cursor: StateKey | null = bestEndKey;
  while (cursor) {
    const p = prev.get(cursor);
    if (!p) break;
    if (p.viaEdge) pathEdges.push(p.viaEdge);
    cursor = p.prevKey;
  }
  pathEdges.reverse();
  return pathEdges;
}

function buildJourneySteps(edges: TransportEdge[]) {
  const steps: JourneyStep[] = [];
  let totalWalkingMeters = 0;

  const startWalkMeters = 150;
  steps.push({
    type: "walk",
    from: edges[0]?.from ?? "",
    to: edges[0]?.from ?? "",
    travelTime: 2,
    fare: 0,
    walkingMeters: startWalkMeters,
    hint: "Easy entry walk",
  });
  totalWalkingMeters += startWalkMeters;

  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i]!;
    const prevEdge = edges[i - 1] ?? null;
    if (prevEdge && (prevEdge.line !== edge.line || prevEdge.type !== edge.type)) {
      const changeWalk = 200;
      steps.push({
        type: "change",
        from: prevEdge.to,
        to: prevEdge.to,
        travelTime: 3,
        fare: 0,
        walkingMeters: changeWalk,
        hint: `Switch to ${edge.line}`,
      });
      totalWalkingMeters += changeWalk;
    }

    steps.push({
      type: edge.type,
      from: edge.from,
      to: edge.to,
      line: edge.line,
      travelTime: edge.travelTime,
      fare: edge.fare,
      hint: directionHint(edge),
      lineColor: lineColor(edge.line),
    });
  }

  const endWalkMeters = 150;
  steps.push({
    type: "walk",
    from: edges[edges.length - 1]?.to ?? "",
    to: edges[edges.length - 1]?.to ?? "",
    travelTime: 2,
    fare: 0,
    walkingMeters: endWalkMeters,
    hint: "Short exit walk",
  });
  totalWalkingMeters += endWalkMeters;

  return { steps, totalWalkingMeters };
}

function computeDifficulty(changes: number, totalWalking: number) {
  if (changes <= 1 && totalWalking <= 700) return "Easy" as const;
  if (changes <= 2 && totalWalking <= 1100) return "Moderate" as const;
  return "Complex" as const;
}

function cabEstimate(totalTime: number) {
  const estimatedTime = Math.max(10, Math.round(totalTime * 0.6));
  const estimatedDistanceKm = totalTime * 0.3;
  const estimatedFare = Math.round(55 + estimatedDistanceKm * 14);
  return {
    estimatedTime,
    estimatedFare,
    note: "Cab estimate varies by traffic and surge",
  } satisfies CabComparison;
}

export function planJourney(input: {
  from: string;
  to: string;
  mode: string;
}): JourneyResponse {
  const mode = normalizeMode(input.mode);
  const fromStop = resolveStopName(input.from);
  const toStop = resolveStopName(input.to);

  if (!fromStop || !toStop) {
    const supported = knownStops.join(", ");
    return {
      totalTime: 0,
      totalFare: 0,
      totalWalking: 0,
      difficulty: "Easy",
      explanation: `This demo network currently supports: ${supported}. Try using one of these stop names.`,
      cabComparison: { estimatedTime: 0, estimatedFare: 0, note: "No cab estimate for this request" },
      steps: [],
    };
  }

  if (fromStop === toStop) {
    return {
      totalTime: 5,
      totalFare: 0,
      totalWalking: 400,
      difficulty: "Easy",
      explanation: "You’re already there. Keep it simple: a short walk usually wins.",
      cabComparison: cabEstimate(5),
      steps: [
        { type: "walk", from: fromStop, to: toStop, travelTime: 5, fare: 0, walkingMeters: 400 },
      ],
    };
  }

  const edges = dijkstraRoute(fromStop, toStop, mode);
  if (!edges || edges.length === 0) {
    return {
      totalTime: 0,
      totalFare: 0,
      totalWalking: 0,
      difficulty: "Complex",
      explanation:
        "No route found in this simplified dataset. Try switching mode or choose supported stops.",
      cabComparison: { estimatedTime: 0, estimatedFare: 0, note: "No cab estimate for this request" },
      steps: [],
    };
  }

  const changes = edges.reduce((count, edge, idx) => {
    if (idx === 0) return 0;
    const prev = edges[idx - 1]!;
    return count + (prev.line !== edge.line || prev.type !== edge.type ? 1 : 0);
  }, 0);

  const { steps, totalWalkingMeters } = buildJourneySteps(edges);

  const totalFare = steps.reduce((sum, s) => sum + s.fare, 0);
  const totalTime = steps.reduce((sum, s) => sum + s.travelTime, 0);

  const difficulty = computeDifficulty(changes, totalWalkingMeters);

  const explanation = buildExplanation({
    mode,
    changes,
    totalTime,
    totalFare,
    totalWalkingMeters,
  });

  return {
    totalTime,
    totalFare,
    totalWalking: totalWalkingMeters,
    difficulty,
    explanation,
    cabComparison: cabEstimate(totalTime),
    steps,
  };
}

function normalizeMode(mode: string): RouteMode {
  const m = normalizeText(mode);
  if (!m) return "smart";
  if (m.includes("metro")) return "metro";
  if (m.includes("bus")) return "bus";
  if (m.includes("fast")) return "fastest";
  if (m.includes("cheap")) return "cheapest";
  if (m.includes("least")) return "least_changes";
  if (m.includes("smart")) return "smart";
  return "smart";
}

function buildExplanation(input: {
  mode: RouteMode;
  changes: number;
  totalTime: number;
  totalFare: number;
  totalWalkingMeters: number;
}) {
  const modeText =
    input.mode === "smart"
      ? "Smart Mix balances time, cost, and simplicity."
      : input.mode === "fastest"
        ? "Fastest prioritizes time even if it adds a change."
        : input.mode === "cheapest"
          ? "Cheapest prioritizes fare even if it takes longer."
          : input.mode === "least_changes"
            ? "Least Changes prioritizes fewer switches."
            : input.mode === "metro"
              ? "Metro Only sticks to metro lines where possible."
              : "Bus Only sticks to buses where possible.";

  const changeText =
    input.changes === 0
      ? "No line switches."
      : input.changes === 1
        ? "One simple switch."
        : `${input.changes} switches — follow the timeline step-by-step.`;

  const walkText =
    input.totalWalkingMeters <= 600
      ? "Light walking load."
      : input.totalWalkingMeters <= 1100
        ? "A bit of walking between steps."
        : "Walking-heavy route — keep comfy shoes.";

  return `${modeText} ${changeText} ${walkText} Estimated ${input.totalTime} mins and INR ${input.totalFare}.`;
}
