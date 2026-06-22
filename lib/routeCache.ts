import type { PlannerResponse, PlannerRoute } from "./indiaTravelPlanner";
import { supabase } from "./supabaseClient";

type CachedRouteRow = {
  from_city: string;
  to_city: string;
  travel_time: string;
  route: PlannerRoute[];
  created_at: string;
};

function isPlannerRoute(value: unknown): value is PlannerRoute {
  if (!value || typeof value !== "object") return false;

  const route = value as Record<string, unknown>;
  return (
    typeof route.route_type === "string" &&
    typeof route.summary === "string" &&
    typeof route.estimated_time === "string" &&
    typeof route.estimated_cost === "string" &&
    Array.isArray(route.steps) &&
    route.steps.every((step) => typeof step === "string")
  );
}

function isCachedRouteRow(value: unknown): value is CachedRouteRow {
  if (!value || typeof value !== "object") return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.from_city === "string" &&
    typeof row.to_city === "string" &&
    typeof row.travel_time === "string" &&
    Array.isArray(row.route) &&
    row.route.every(isPlannerRoute)
  );
}

function normalizeLocation(value: string) {
  return value.trim();
}

export async function getCachedRoute(from: string, to: string): Promise<PlannerResponse | null> {
  if (!supabase) return null;

  const normalizedFrom = normalizeLocation(from);
  const normalizedTo = normalizeLocation(to);

  try {
    const { data, error } = await supabase
      .from("routes_cache")
      .select("from_city, to_city, travel_time, route, created_at")
      .eq("from_city", normalizedFrom)
      .eq("to_city", normalizedTo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !isCachedRouteRow(data)) {
      return null;
    }

    return {
      start_location: data.from_city,
      destination: data.to_city,
      routes: ensureThreeRoutes(data.route),
    };
  } catch {
    return null;
  }
}

export async function cacheGeneratedRoute(plan: PlannerResponse): Promise<void> {
  if (!supabase) return;

  try {
    await supabase.from("routes_cache").insert({
      from_city: normalizeLocation(plan.start_location),
      to_city: normalizeLocation(plan.destination),
      travel_time: plan.routes[0]?.estimated_time ?? "Unknown",
      route: plan.routes,
    });
  } catch {
    // Cache writes should never block the planner response.
  }
}

function ensureThreeRoutes(routes: PlannerRoute[]): [PlannerRoute, PlannerRoute, PlannerRoute] {
  const fallback = routes[0] ?? {
    route_type: "Route unavailable",
    summary: "Cached route data is incomplete.",
    estimated_time: "Unknown",
    estimated_cost: "Unknown",
    steps: [],
  };

  return [
    routes[0] ?? fallback,
    routes[1] ?? fallback,
    routes[2] ?? fallback,
  ];
}
