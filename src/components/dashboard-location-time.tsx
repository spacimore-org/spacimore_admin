"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { CalendarDays, Clock3, MapPin } from "lucide-react";

const clockTimeZone = "Africa/Lagos";

type LocationState = {
  label: string;
  description: string;
};

type LocationTimeContextValue = {
  now: Date | null;
  location: LocationState;
};

const LocationTimeContext = createContext<LocationTimeContextValue | null>(null);

function getTimeZonePlace(timeZone: string) {
  const place = timeZone.split("/").pop()?.replace(/_/g, " ");
  return place && place !== "UTC" && place !== "GMT" ? place : null;
}

function formatCoordinates(latitude: number, longitude: number) {
  const latitudeDirection = latitude >= 0 ? "N" : "S";
  const longitudeDirection = longitude >= 0 ? "E" : "W";
  return `${Math.abs(latitude).toFixed(2)} ${latitudeDirection}, ${Math.abs(longitude).toFixed(2)} ${longitudeDirection}`;
}

export function DashboardLocationTimeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [location, setLocation] = useState<LocationState>({
    label: "Detecting location",
    description: "Checking browser time zone and device location.",
  });

  useEffect(() => {
    let active = true;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const estimatedPlace = getTimeZonePlace(timeZone);
    const estimatedLabel = estimatedPlace ? `${estimatedPlace} (estimated)` : "Location unavailable";

    const updateTime = () => setNow(new Date());
    updateTime();
    const intervalId = window.setInterval(updateTime, 60_000);

    if (!navigator.geolocation) {
      const locationTimer = window.setTimeout(() => {
        if (!active) return;
        setLocation({
          label: estimatedLabel,
          description: `Device location is unavailable; showing the time zone estimate from ${timeZone}.`,
        });
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(locationTimer);
        window.clearInterval(intervalId);
      };
    }

    const estimateTimer = window.setTimeout(() => {
      if (!active) return;
      setLocation({
        label: estimatedLabel,
        description: `Place estimate from browser time zone ${timeZone}.`,
      });
    }, 0);

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!active) return;
        const coordinates = formatCoordinates(coords.latitude, coords.longitude);
        setLocation({
          label: coordinates,
          description: estimatedPlace
            ? `Device GPS coordinates. Browser time zone estimate: ${estimatedPlace} (${timeZone}).`
            : `Device GPS coordinates. Browser time zone: ${timeZone}.`,
        });
      },
      (error) => {
        if (!active) return;
        const reason = error.code === error.PERMISSION_DENIED
          ? "permission was denied"
          : error.code === error.POSITION_UNAVAILABLE
            ? "is unavailable"
            : "timed out";
        setLocation({
          label: estimatedLabel,
          description: `Device location ${reason}; showing the time zone estimate from ${timeZone}.`,
        });
      },
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );

    return () => {
      active = false;
      window.clearTimeout(estimateTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <LocationTimeContext.Provider value={{ now, location }}>
      {children}
    </LocationTimeContext.Provider>
  );
}

export function DashboardLocationAndTime({ iconSize }: { iconSize: number }) {
  const context = useContext(LocationTimeContext);
  if (!context) {
    throw new Error("DashboardLocationAndTime must be used within DashboardLocationTimeProvider.");
  }

  const { location, now } = context;
  const date = now
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: clockTimeZone }).format(now)
    : "Loading date";
  const time = now
    ? `${new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: clockTimeZone }).format(now)} WAT`
    : "Loading time";

  return (
    <>
      <span className="topbar-chip" title={location.description}>
        <MapPin aria-hidden="true" size={iconSize} />
        {location.label}
      </span>
      <span className="topbar-chip">
        <CalendarDays aria-hidden="true" size={iconSize} />
        {date}
      </span>
      <span className="topbar-chip">
        <Clock3 aria-hidden="true" size={iconSize} />
        {time}
      </span>
    </>
  );
}
