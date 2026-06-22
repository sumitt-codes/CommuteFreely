export type TransportType = "metro" | "bus";

export type TransportEdge = {
  from: string;
  to: string;
  travelTime: number;
  fare: number;
  line: string;
  type: TransportType;
};

export type MetroLineId = "green" | "purple";

export const metroLineStations: Record<MetroLineId, readonly string[]> = {
  green: ["Yeshwanthpur", "Rajajinagar", "Majestic"],
  purple: ["MG Road", "Majestic", "Indiranagar"],
} as const;

export const transportEdges: readonly TransportEdge[] = [
  {
    from: "Hebbal",
    to: "Yeshwanthpur",
    travelTime: 12,
    fare: 15,
    line: "401B",
    type: "bus",
  },
  {
    from: "Yeshwanthpur",
    to: "Rajajinagar",
    travelTime: 8,
    fare: 10,
    line: "Green Line",
    type: "metro",
  },
  {
    from: "Rajajinagar",
    to: "Majestic",
    travelTime: 7,
    fare: 10,
    line: "Green Line",
    type: "metro",
  },
  {
    from: "Majestic",
    to: "MG Road",
    travelTime: 10,
    fare: 10,
    line: "Purple Line",
    type: "metro",
  },
  {
    from: "Majestic",
    to: "Indiranagar",
    travelTime: 12,
    fare: 10,
    line: "Purple Line",
    type: "metro",
  },
] as const;

export const knownStops = Array.from(
  new Set(transportEdges.flatMap((e) => [e.from, e.to])),
).sort((a, b) => a.localeCompare(b));

export function buildAdjacencyList(edges: readonly TransportEdge[]) {
  const adjacency = new Map<string, TransportEdge[]>();
  for (const edge of edges) {
    const forward: TransportEdge = { ...edge };
    const reverse: TransportEdge = { ...edge, from: edge.to, to: edge.from };

    const f = adjacency.get(forward.from) ?? [];
    f.push(forward);
    adjacency.set(forward.from, f);

    const r = adjacency.get(reverse.from) ?? [];
    r.push(reverse);
    adjacency.set(reverse.from, r);
  }
  return adjacency;
}

export const bengaluruBias = {
  center: { lat: 12.9716, lng: 77.5946 },
  radiusMeters: 30000,
} as const;

