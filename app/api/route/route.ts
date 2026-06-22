import { NextResponse } from "next/server";
import { planJourney } from "../../../lib/dijkstra";

type RouteRequestBody = {
  from?: string;
  to?: string;
  mode?: string;
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function POST(request: Request) {
  let body: RouteRequestBody;
  try {
    body = (await request.json()) as RouteRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  if (!isNonEmptyString(body.from) || !isNonEmptyString(body.to)) {
    return NextResponse.json(
      { error: "Missing required fields: from, to" },
      { status: 400 },
    );
  }

  const journey = planJourney({
    from: body.from,
    to: body.to,
    mode: body.mode ?? "Smart Mix",
  });

  return NextResponse.json(journey, { status: 200 });
}

