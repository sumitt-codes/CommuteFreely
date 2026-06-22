"use client";

import { motion } from "framer-motion";
import { LoaderCircle, MapPin, Navigation2, Sparkles, Layers } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { bengaluruBias } from "../lib/transportData";

export type ModeOption = {
  id: string;
  label: string;
};

export type PlaceSelection = {
  label: string;
  placeId: string;
  lat: number;
  lng: number;
};

export type HeroFormValue = {
  fromText: string;
  toText: string;
  fromPlace: PlaceSelection | null;
  toPlace: PlaceSelection | null;
  mode: ModeOption;
};

type GoogleMapsGlobal = {
  maps: {
    places: {
      Autocomplete: new (
        input: HTMLInputElement,
        opts?: google.maps.places.AutocompleteOptions,
      ) => google.maps.places.Autocomplete;
    };
    LatLng: new (lat: number, lng: number) => google.maps.LatLng;
    LatLngBounds: new (
      sw?: google.maps.LatLng | google.maps.LatLngLiteral,
      ne?: google.maps.LatLng | google.maps.LatLngLiteral,
    ) => google.maps.LatLngBounds;
  };
};

let googleMapsScriptPromise: Promise<void> | null = null;

const googleApiKey =
  typeof process.env.NEXT_PUBLIC_GOOGLE_API_KEY === "string" &&
  process.env.NEXT_PUBLIC_GOOGLE_API_KEY.trim().length > 0
    ? process.env.NEXT_PUBLIC_GOOGLE_API_KEY.trim()
    : null;

function getGoogleMapsGlobal(): GoogleMapsGlobal | null {
  const g = (window as unknown as { google?: GoogleMapsGlobal }).google;
  if (!g?.maps?.places?.Autocomplete) return null;
  return g;
}

function loadGoogleMapsScript(apiKey: string) {
  if (typeof window === "undefined") return Promise.resolve();
  if (googleMapsScriptPromise) return googleMapsScriptPromise;
  googleMapsScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-google-maps="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Script failed")));
      if (getGoogleMapsGlobal()) resolve();
      return;
    }

    const script = document.createElement("script");
    script.dataset.googleMaps = "true";
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=places`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Script failed"));
    document.head.appendChild(script);
  });
  return googleMapsScriptPromise;
}

function bengaluruBounds() {
  const lat = bengaluruBias.center.lat;
  const lng = bengaluruBias.center.lng;
  const radius = bengaluruBias.radiusMeters;
  const deltaLat = radius / 111_320;
  const deltaLng = radius / (111_320 * Math.cos((lat * Math.PI) / 180));

  return {
    north: lat + deltaLat,
    south: lat - deltaLat,
    east: lng + deltaLng,
    west: lng - deltaLng,
  };
}

function createAutocomplete(
  input: HTMLInputElement,
  onPlaceSelected: (place: PlaceSelection) => void,
) {
  const g = getGoogleMapsGlobal();
  if (!g) return null;

  const bounds = bengaluruBounds();
  const autocomplete = new g.maps.places.Autocomplete(input, {
    fields: ["place_id", "geometry", "name", "formatted_address"],
    componentRestrictions: { country: "in" },
    bounds: new g.maps.LatLngBounds(
      new g.maps.LatLng(bounds.south, bounds.west),
      new g.maps.LatLng(bounds.north, bounds.east),
    ),
    strictBounds: false,
  });

  autocomplete.addListener("place_changed", () => {
    const place = autocomplete.getPlace();
    const location = place.geometry?.location;
    const placeId = place.place_id;
    if (!location || !placeId) return;
    const label =
      place.name ||
      place.formatted_address ||
      (input.value.trim().length > 0 ? input.value.trim() : "Selected place");
    onPlaceSelected({
      label,
      placeId,
      lat: location.lat(),
      lng: location.lng(),
    });
  });

  return autocomplete;
}

const modes: readonly ModeOption[] = [
  { id: "smart", label: "Smart Mix" },
  { id: "metro", label: "Metro Only" },
  { id: "bus", label: "Bus Only" },
  { id: "fastest", label: "Fastest" },
  { id: "cheapest", label: "Cheapest" },
  { id: "least_changes", label: "Least Changes" },
] as const;

export function HeroForm(props: {
  onPlan: (value: HeroFormValue) => void;
  defaultModeId?: string;
  disabled?: boolean;
  selectedCity?: string | null;
  demoStops?: string[];
}) {
  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [modeId, setModeId] = useState(props.defaultModeId ?? "smart");
  const [fromPlace, setFromPlace] = useState<PlaceSelection | null>(null);
  const [toPlace, setToPlace] = useState<PlaceSelection | null>(null);

  const [googleStatus, setGoogleStatus] = useState<
    "idle" | "loading" | "ready" | "error" | "disabled"
  >(googleApiKey ? "loading" : "disabled");
  const [googleError, setGoogleError] = useState<string | null>(null);

  const fromInputRef = useRef<HTMLInputElement | null>(null);
  const toInputRef = useRef<HTMLInputElement | null>(null);
  const fromAutocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const toAutocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const mode = useMemo(() => {
    return modes.find((m) => m.id === modeId) ?? modes[0]!;
  }, [modeId]);

  useEffect(() => {
    if (!googleApiKey) return;

    let cancelled = false;

    loadGoogleMapsScript(googleApiKey)
      .then(() => {
        if (cancelled) return;
        if (!fromInputRef.current || !toInputRef.current) return;

        if (!getGoogleMapsGlobal()) {
          setGoogleStatus("error");
          setGoogleError("Google Places did not load. You can still type manually.");
          return;
        }

        fromAutocompleteRef.current?.unbindAll?.();
        toAutocompleteRef.current?.unbindAll?.();

        fromAutocompleteRef.current = createAutocomplete(fromInputRef.current, (p) => {
          setFromText(p.label);
          setFromPlace(p);
        });
        toAutocompleteRef.current = createAutocomplete(toInputRef.current, (p) => {
          setToText(p.label);
          setToPlace(p);
        });

        setGoogleStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setGoogleStatus("error");
        setGoogleError("Google Places failed to load. You can still type manually.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync inputs on city change
  useEffect(() => {
    setFromText("");
    setToText("");
    setFromPlace(null);
    setToPlace(null);
  }, [props.selectedCity]);

  const canSubmit =
    !props.disabled && fromText.trim().length > 0 && toText.trim().length > 0;
  const fromPlaceholder = props.demoStops?.[0] ?? "Start location";
  const toPlaceholder = props.demoStops?.[1] ?? "Destination";

  const handleQuickSelectFrom = (stop: string) => {
    setFromText(stop);
    setFromPlace(null);
  };

  const handleQuickSelectTo = (stop: string) => {
    setToText(stop);
    setToPlace(null);
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-foreground uppercase tracking-wide">
          Plan Commute
        </h3>
        <p className="text-xs text-text-muted mt-1">
          {props.selectedCity
            ? `Select stations in ${props.selectedCity}`
            : "Select a city to start planning"}
        </p>
      </div>

      <div className="space-y-4">
        {/* Origin Input */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
            Starting Location
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              ref={fromInputRef}
              value={fromText}
              onChange={(e) => {
                setFromText(e.target.value);
                setFromPlace(null);
              }}
              placeholder={fromPlaceholder}
              disabled={props.disabled}
              className="h-11 w-full rounded-lg border border-card-border bg-background pl-11 pr-4 text-sm text-foreground placeholder-text-muted/60 outline-none transition focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
              autoComplete="off"
            />
          </div>
        </div>

        {/* Destination Input */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
            Destination Stop
          </label>
          <div className="relative">
            <Navigation2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted rotate-45" />
            <input
              ref={toInputRef}
              value={toText}
              onChange={(e) => {
                setToText(e.target.value);
                setToPlace(null);
              }}
              placeholder={toPlaceholder}
              disabled={props.disabled}
              className="h-11 w-full rounded-lg border border-card-border bg-background pl-11 pr-4 text-sm text-foreground placeholder-text-muted/60 outline-none transition focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
              autoComplete="off"
            />
          </div>
        </div>
      </div>

      {/* Mode selection control */}
      <div className="mt-6">
        <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
          Route Preference
        </label>
        <div className="flex flex-wrap gap-2">
          {modes.map((m) => {
            const active = modeId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setModeId(m.id)}
                disabled={props.disabled}
                className={`rounded-lg border px-3 py-1.5 text-xs transition duration-200 cursor-pointer ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-card-border bg-card-bg text-foreground hover:bg-accent disabled:opacity-30"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Quick-Select Demo Stops (UX Tweak) */}
      {props.demoStops && props.demoStops.length > 0 ? (
        <div className="mt-6 border-t border-card-border pt-5">
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-3">
            Suggested Locations
          </div>
          
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[9px] font-semibold text-text-muted bg-accent px-1.5 py-0.5 rounded shrink-0">FROM</span>
              {props.demoStops.map((stop) => (
                <button
                  key={`from-${stop}`}
                  type="button"
                  onClick={() => handleQuickSelectFrom(stop)}
                  className={`px-2 py-0.5 rounded text-[11px] transition duration-200 border cursor-pointer ${
                    fromText === stop
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-card-bg border-card-border text-foreground hover:bg-accent"
                  }`}
                >
                  {stop}
                </button>
              ))}
            </div>
            
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[9px] font-semibold text-text-muted bg-accent px-1.5 py-0.5 rounded shrink-0">TO</span>
              {props.demoStops.map((stop) => (
                <button
                  key={`to-${stop}`}
                  type="button"
                  onClick={() => handleQuickSelectTo(stop)}
                  className={`px-2 py-0.5 rounded text-[11px] transition duration-200 border cursor-pointer ${
                    toText === stop
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-card-bg border-card-border text-foreground hover:bg-accent"
                  }`}
                >
                  {stop}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Google API status */}
      <div className="mt-4 flex flex-col gap-2">
        {googleStatus === "loading" ? (
          <div className="flex items-center gap-2 text-[11px] text-text-muted">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin text-primary" />
            Loading autocomplete address engine...
          </div>
        ) : null}

        {googleStatus === "error" && googleError ? (
          <div className="text-[11px] text-red-500">{googleError}</div>
        ) : null}

        {props.disabled ? (
          <div className="rounded-lg border border-card-border bg-accent px-4 py-2.5 text-xs text-text-muted">
            Choose a city to activate the route planner.
          </div>
        ) : null}
      </div>

      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        type="button"
        disabled={!canSubmit}
        onClick={() => {
          if (!canSubmit) return;
          props.onPlan({
            fromText: fromText.trim(),
            toText: toText.trim(),
            fromPlace,
            toPlace,
            mode,
          });
        }}
        className={`mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold tracking-wide transition-all duration-300 cursor-pointer ${
          canSubmit
            ? "bg-primary text-white hover:bg-primary-hover shadow-sm"
            : "cursor-not-allowed bg-accent text-text-muted/50 border border-card-border"
        }`}
      >
        Plan Commute Route
      </motion.button>
    </div>
  );
}

