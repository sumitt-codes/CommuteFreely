export type CuratedRouteLeg = {
  type: "bus" | "metro" | "walk";
  number?: string;
  line?: string;
  from: string;
  to: string;
};

export type CuratedRoutePlan = {
  city: string;
  from: string;
  to: string;
  route: CuratedRouteLeg[];
  totalTime: string;
  fareEstimate: string;
  transfers: string;
  confidence: string;
};

export const demoStopsByCity: Record<string, string[]> = {
  Bengaluru: ["Hebbal", "Indiranagar", "Majestic", "MG Road", "Rajajinagar", "Yeshwanthpur"],
  Delhi: ["Dwarka", "Kashmere Gate", "Rajiv Chowk"],
  Hyderabad: ["Ameerpet", "LB Nagar", "Miyapur"],
};

export const routesData: Record<string, CuratedRoutePlan[]> = {
  Bengaluru: [
    {
      city: "Bengaluru",
      from: "Hebbal",
      to: "MG Road",
      route: [
        { type: "bus", number: "401B", from: "Hebbal", to: "Yeshwanthpur" },
        { type: "metro", line: "Green Line", from: "Yeshwanthpur", to: "Majestic" },
        { type: "metro", line: "Purple Line", from: "Majestic", to: "MG Road" },
      ],
      totalTime: "42 minutes",
      fareEstimate: "\u20B935",
      transfers: "1",
      confidence: "high",
    },
    {
      city: "Bengaluru",
      from: "Indiranagar",
      to: "Majestic",
      route: [{ type: "metro", line: "Purple Line", from: "Indiranagar", to: "Majestic" }],
      totalTime: "25 minutes",
      fareEstimate: "\u20B930",
      transfers: "0",
      confidence: "high",
    },
    {
      city: "Bengaluru",
      from: "Hebbal",
      to: "Majestic",
      route: [
        { type: "bus", number: "401B", from: "Hebbal", to: "Yeshwanthpur" },
        { type: "metro", line: "Green Line", from: "Yeshwanthpur", to: "Majestic" },
      ],
      totalTime: "31 minutes",
      fareEstimate: "\u20B925",
      transfers: "1",
      confidence: "high",
    },
  ],
  Delhi: [
    {
      city: "Delhi",
      from: "Rajiv Chowk",
      to: "Kashmere Gate",
      route: [{ type: "metro", line: "Yellow Line", from: "Rajiv Chowk", to: "Kashmere Gate" }],
      totalTime: "18 minutes",
      fareEstimate: "\u20B925",
      transfers: "0",
      confidence: "high",
    },
    {
      city: "Delhi",
      from: "Dwarka",
      to: "Rajiv Chowk",
      route: [{ type: "metro", line: "Blue Line", from: "Dwarka", to: "Rajiv Chowk" }],
      totalTime: "34 minutes",
      fareEstimate: "\u20B935",
      transfers: "0",
      confidence: "medium",
    },
  ],
  Hyderabad: [
    {
      city: "Hyderabad",
      from: "Ameerpet",
      to: "LB Nagar",
      route: [{ type: "metro", line: "Red Line", from: "Ameerpet", to: "LB Nagar" }],
      totalTime: "30 minutes",
      fareEstimate: "\u20B930",
      transfers: "0",
      confidence: "high",
    },
    {
      city: "Hyderabad",
      from: "Miyapur",
      to: "Ameerpet",
      route: [{ type: "metro", line: "Blue Line", from: "Miyapur", to: "Ameerpet" }],
      totalTime: "22 minutes",
      fareEstimate: "\u20B928",
      transfers: "0",
      confidence: "medium",
    },
  ],
};
