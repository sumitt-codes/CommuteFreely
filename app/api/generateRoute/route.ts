import { NextResponse } from "next/server";
import { planIndianTravel } from "../../../lib/indiaTravelPlanner";
import { cacheGeneratedRoute, getCachedRoute } from "../../../lib/routeCache";

type GenerateRouteBody = {
  from?: string;
  to?: string;
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function POST(request: Request) {
  let body: GenerateRouteBody;
  try {
    body = (await request.json()) as GenerateRouteBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isNonEmptyString(body.from) || !isNonEmptyString(body.to)) {
    return NextResponse.json(
      { error: "Missing required fields: from, to" },
      { status: 400 },
    );
  }

  const from = body.from.trim();
  const to = body.to.trim();

  const cachedPlan = await getCachedRoute(from, to);
  if (cachedPlan) {
    return NextResponse.json(cachedPlan, { status: 200 });
  }

  const plan = planIndianTravel(from, to);
  void cacheGeneratedRoute(plan);

  return NextResponse.json(plan, { status: 200 });
}
