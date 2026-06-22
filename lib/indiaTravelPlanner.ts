export type PlannerRoute = {
  route_type: string;
  summary: string;
  estimated_time: string;
  estimated_cost: string;
  steps: string[];
};

export type PlannerResponse = {
  start_location: string;
  destination: string;
  routes: [PlannerRoute, PlannerRoute, PlannerRoute];
};

type CityProfile = {
  name: string;
  keywords: string[];
  lat: number;
  lng: number;
  metro: boolean;
  metroLine: string;
  fallbackBus: string;
  airport: string;
  railway: string;
  centralBusStand: string;
};

const CITY_PROFILES: CityProfile[] = [
  {
    name: "Delhi NCR",
    keywords: ["delhi", "noida", "gurgaon", "gurugram", "ghaziabad", "faridabad", "dwarka", "aiims", "saket"],
    lat: 28.6139,
    lng: 77.209,
    metro: true,
    metroLine: "Yellow Line",
    fallbackBus: "DTC 534A",
    airport: "IGI Airport (T3)",
    railway: "New Delhi Railway Station",
    centralBusStand: "Kashmere Gate ISBT",
  },
  {
    name: "Bengaluru",
    keywords: [
      "bengaluru",
      "bangalore",
      "whitefield",
      "marathahalli",
      "electronic city",
      "indiranagar",
      "majestic",
      "jalahalli",
      "mantri mall",
      "malleshwaram",
      "yeshwanthpur",
      "rajajinagar",
    ],
    lat: 12.9716,
    lng: 77.5946,
    metro: true,
    metroLine: "Purple Line",
    fallbackBus: "BMTC 500D",
    airport: "Kempegowda International Airport",
    railway: "KSR Bengaluru City Junction",
    centralBusStand: "Kempegowda Bus Station (Majestic)",
  },
  {
    name: "Hyderabad",
    keywords: ["hyderabad", "hitec", "madhapur", "ameerpet", "secunderabad", "gachibowli"],
    lat: 17.385,
    lng: 78.4867,
    metro: true,
    metroLine: "Blue Line",
    fallbackBus: "TSRTC 127K",
    airport: "Rajiv Gandhi International Airport",
    railway: "Secunderabad Junction",
    centralBusStand: "MGBS",
  },
  {
    name: "Mumbai",
    keywords: ["mumbai", "andheri", "bkc", "borivali", "thane", "navi mumbai", "bandra"],
    lat: 19.076,
    lng: 72.8777,
    metro: true,
    metroLine: "Metro Line 1",
    fallbackBus: "BEST A-340",
    airport: "Chhatrapati Shivaji Maharaj International Airport",
    railway: "CSTM",
    centralBusStand: "Dadar TT",
  },
  {
    name: "Chennai",
    keywords: ["chennai", "tambaram", "guindy", "adyar", "anna nagar", "velachery"],
    lat: 13.0827,
    lng: 80.2707,
    metro: true,
    metroLine: "Blue Line",
    fallbackBus: "MTC 21G",
    airport: "Chennai International Airport",
    railway: "Chennai Central",
    centralBusStand: "CMBT Koyambedu",
  },
  {
    name: "Kolkata",
    keywords: ["kolkata", "howrah", "salt lake", "new town", "dum dum"],
    lat: 22.5726,
    lng: 88.3639,
    metro: true,
    metroLine: "Blue Line",
    fallbackBus: "WBTC S12",
    airport: "Netaji Subhas Chandra Bose International Airport",
    railway: "Howrah Junction",
    centralBusStand: "Esplanade Bus Terminus",
  },
  {
    name: "Lucknow",
    keywords: ["lucknow", "hazratganj", "gomti nagar", "charbagh"],
    lat: 26.8467,
    lng: 80.9462,
    metro: true,
    metroLine: "Red Line",
    fallbackBus: "UPSRTC 301",
    airport: "Chaudhary Charan Singh Airport",
    railway: "Lucknow Charbagh",
    centralBusStand: "Alambagh Bus Stand",
  },
];

const LANDMARK_CITY_HINTS: Record<string, CityProfile["name"]> = {
  "jalahalli east": "Bengaluru",
  "jalahalli": "Bengaluru",
  "mantri mall": "Bengaluru",
  "orion mall": "Bengaluru",
  "rajajinagar": "Bengaluru",
  "malleshwaram": "Bengaluru",
  "whitefield": "Bengaluru",
  "marathahalli": "Bengaluru",
  "cyber hub": "Delhi NCR",
  "sector 18 noida": "Delhi NCR",
  "aiims delhi": "Delhi NCR",
};

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function inferCity(input: string): CityProfile | null {
  const normalized = normalizeText(input);
  for (const city of CITY_PROFILES) {
    if (city.keywords.some((key) => normalized.includes(key))) return city;
  }
  for (const [hint, cityName] of Object.entries(LANDMARK_CITY_HINTS)) {
    if (normalized.includes(hint)) {
      return CITY_PROFILES.find((city) => city.name === cityName) ?? null;
    }
  }
  return null;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return 6371 * c;
}

function inferHub(label: string, city: CityProfile | null, type: "start" | "end") {
  const text = normalizeText(label);

  if (city?.name === "Delhi NCR") {
    if (text.includes("aiims")) return "AIIMS Metro Station";
    if (text.includes("cyber hub")) return "Sikanderpur Metro Station";
    if (text.includes("sector 18")) return "Noida Sector 18 Metro Station";
    if (text.includes("dwarka")) return "Dwarka Sector 21 Metro Station";
  }

  if (city?.name === "Bengaluru") {
    if (text.includes("whitefield")) return "Kadugodi Tree Park Metro Station";
    if (text.includes("marathahalli")) return "Marathahalli Bridge Bus Stop";
    if (text.includes("electronic city")) return "Electronic City Bus Station";
    if (text.includes("majestic")) return "Nadaprabhu Kempegowda Metro Station";
  }

  if (city?.metro) return `${type === "start" ? "Nearest" : "Destination-side"} Metro Station (${city.name})`;
  if (city) return `${city.centralBusStand}`;
  return `${type === "start" ? "Nearest major bus stop" : "Nearest transit hub to destination"}`;
}

function roundToNearest5(value: number) {
  return Math.max(5, Math.round(value / 5) * 5);
}

function buildIntraCityRoutes(
  start: string,
  destination: string,
  city: CityProfile | null,
): [PlannerRoute, PlannerRoute, PlannerRoute] {
  const metroHubStart = inferHub(start, city, "start");
  const metroHubEnd = inferHub(destination, city, "end");
  const metroLine = city?.metroLine ?? "Main Metro Line";
  const busNo = city?.fallbackBus ?? "Local City Bus";

  const fastest: PlannerRoute = city?.metro
    ? {
        route_type: "Metro Route (Fastest Option)",
        summary: `Metro-first route via ${metroLine} with short first/last-mile walks.`,
        estimated_time: "45-70 min",
        estimated_cost: "Rs 45-140",
        steps: [
          `Walk ~550 meters from ${start} to ${metroHubStart}.`,
          `Take ${metroLine} metro towards central interchange and continue toward ${metroHubEnd}.`,
          `Get down at ${metroHubEnd}.`,
          `Walk ~300 meters or take a short auto ride to reach ${destination}.`,
        ],
      }
    : {
        route_type: "Car/Taxi Route (Fastest Option)",
        summary: "Direct point-to-point road commute with no transfers.",
        estimated_time: "35-65 min",
        estimated_cost: "Rs 220-550",
        steps: [
          `Book a taxi/auto directly from ${start}.`,
          "Follow the main arterial road and avoid inner lanes during peak congestion.",
          `Get dropped near ${destination} and walk ~150 meters to the exact entry point.`,
        ],
      };

  const cheapest: PlannerRoute = {
    route_type: "Bus Route (Cheapest Option)",
    summary: `City bus based route with low fare and moderate travel time.`,
    estimated_time: city?.metro ? "70-110 min" : "55-95 min",
    estimated_cost: "Rs 20-60",
    steps: [
      `Walk ~450 meters from ${start} to the nearest stop near ${metroHubStart}.`,
      `Take Bus No. ${busNo} towards ${city?.centralBusStand ?? "city center bus terminal"}.`,
      `Change to a feeder bus/auto toward ${metroHubEnd}.`,
      `Walk ~250 meters to reach ${destination}.`,
    ],
  };

  const convenient: PlannerRoute = city?.metro
    ? {
        route_type: "Metro + Auto Route (Most Convenient Option)",
        summary: "Balanced route with fewer transfers and reliable travel time.",
        estimated_time: "55-85 min",
        estimated_cost: "Rs 90-220",
        steps: [
          `Take an auto (~2-4 km) from ${start} to ${metroHubStart}.`,
          `Board ${metroLine} and ride to ${metroHubEnd}.`,
          `Exit and take an auto/e-rickshaw to ${destination}.`,
          "Walk ~120 meters from drop-off to the final gate/entrance.",
        ],
      }
    : {
        route_type: "Bus + Auto Route (Most Convenient Option)",
        summary: "Lower cost than taxi with fewer changes than all-bus travel.",
        estimated_time: "50-80 min",
        estimated_cost: "Rs 80-180",
        steps: [
          `Take a shared auto from ${start} to the nearest main bus corridor (~1.5-3 km).`,
          `Board a direct/limited-stop city bus toward ${metroHubEnd}.`,
          `Get down at the nearest stop and take an auto for the last ~2 km.`,
          `Walk ~100 meters to ${destination}.`,
        ],
      };

  return [fastest, cheapest, convenient];
}

function buildIntercityRoutes(
  start: string,
  destination: string,
  startCity: CityProfile | null,
  endCity: CityProfile | null,
  distanceKm: number,
): [PlannerRoute, PlannerRoute, PlannerRoute] {
  const sourceRail = startCity?.railway ?? "nearest major railway station";
  const destRail = endCity?.railway ?? "destination city railway station";
  const sourceAirport = startCity?.airport ?? "nearest airport";
  const destAirport = endCity?.airport ?? "destination airport";
  const sourceBus = startCity?.centralBusStand ?? "origin intercity bus stand";
  const destBus = endCity?.centralBusStand ?? "destination intercity bus stand";

  if (distanceKm >= 1200) {
    return [
      {
        route_type: "Flight + Metro/Taxi Route (Fastest Option)",
        summary: "Best for very long distances with fastest overall door-to-door time.",
        estimated_time: "5-8 hr",
        estimated_cost: "Rs 4200-9800",
        steps: [
          `Take a taxi/metro from ${start} to ${sourceAirport} (walk ~200 meters to terminal).`,
          `Board a direct/one-stop flight to ${destAirport}.`,
          `From ${destAirport}, take metro/airport bus toward ${endCity?.name ?? "city center"}.`,
          `Take an auto for the last stretch and walk ~150 meters to ${destination}.`,
        ],
      },
      {
        route_type: "Train Route (Cheapest Option)",
        summary: "Sleeper/3AC long-distance train with local last-mile commute.",
        estimated_time: "22-36 hr",
        estimated_cost: "Rs 850-2900",
        steps: [
          `Travel from ${start} to ${sourceRail} (walk ~300 meters inside station).`,
          `Board a long-distance express train toward ${destRail}.`,
          `At ${destRail}, take local metro/bus toward destination area.`,
          `Walk ~250 meters to reach ${destination}.`,
        ],
      },
      {
        route_type: "Train + Cab Route (Most Convenient Option)",
        summary: "More predictable than bus, simpler than mixed public transport.",
        estimated_time: "20-32 hr",
        estimated_cost: "Rs 1800-4200",
        steps: [
          `Take a direct cab/auto from ${start} to ${sourceRail}.`,
          "Board a premium overnight express train (2AC/3AC preferred).",
          `Arrive at ${destRail}, then book a cab to ${destination}.`,
          "Walk ~100 meters from the drop point to the exact location.",
        ],
      },
    ];
  }

  return [
    {
      route_type: "Intercity Train Route (Fastest Option)",
      summary: "Fast intercity rail with predictable timing and minimal fatigue.",
      estimated_time: distanceKm >= 700 ? "7-12 hr" : "4-8 hr",
      estimated_cost: distanceKm >= 700 ? "Rs 850-2600" : "Rs 450-1400",
      steps: [
        `Take metro/auto from ${start} to ${sourceRail} (walk ~250 meters to platform).`,
        `Board a fast express/Vande Bharat/Shatabdi toward ${destRail}.`,
        `From ${destRail}, take local metro/bus to destination zone.`,
        `Walk ~200 meters to ${destination}.`,
      ],
    },
    {
      route_type: "Intercity Bus Route (Cheapest Option)",
      summary: "State transport or non-AC bus for lowest travel cost.",
      estimated_time: distanceKm >= 700 ? "13-20 hr" : "6-10 hr",
      estimated_cost: distanceKm >= 700 ? "Rs 500-1600" : "Rs 220-800",
      steps: [
        `Walk ~400 meters from ${start} to nearest bus pickup point or take feeder auto.`,
        `Board state transport/private bus from ${sourceBus} to ${destBus}.`,
        `From ${destBus}, take local bus/shared auto toward destination locality.`,
        `Walk ~220 meters to reach ${destination}.`,
      ],
    },
    {
      route_type: "Cab + Train/Bus Mix (Most Convenient Option)",
      summary: "Comfort-focused route with controlled transfers and flexible timing.",
      estimated_time: distanceKm >= 700 ? "9-15 hr" : "5-9 hr",
      estimated_cost: distanceKm >= 700 ? "Rs 1600-4200" : "Rs 900-2600",
      steps: [
        `Book a cab from ${start} to the most suitable departure hub (${sourceRail} or ${sourceBus}).`,
        "Take premium train/Volvo bus based on departure availability.",
        `On arrival, book a short cab/auto ride toward ${destination}.`,
        "Walk ~120 meters from drop-off to final destination.",
      ],
    },
  ];
}

export function planIndianTravel(start: string, destination: string): PlannerResponse {
  const cleanStart = start.trim();
  const cleanDestination = destination.trim();
  const startCity = inferCity(cleanStart);
  const endCity = inferCity(cleanDestination);

  const sameCity = startCity && endCity ? startCity.name === endCity.name : false;

  let routes: [PlannerRoute, PlannerRoute, PlannerRoute];

  if (sameCity) {
    routes = buildIntraCityRoutes(cleanStart, cleanDestination, startCity);
  } else {
    const fallbackStart = startCity ?? CITY_PROFILES[0];
    const fallbackEnd = endCity ?? CITY_PROFILES[1];
    const distanceKm = haversineKm(
      fallbackStart.lat,
      fallbackStart.lng,
      fallbackEnd.lat,
      fallbackEnd.lng,
    );
    const normalizedDistance = roundToNearest5(distanceKm);
    routes = buildIntercityRoutes(cleanStart, cleanDestination, startCity, endCity, normalizedDistance);
  }

  return {
    start_location: cleanStart,
    destination: cleanDestination,
    routes,
  };
}
