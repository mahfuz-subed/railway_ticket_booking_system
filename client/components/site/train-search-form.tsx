"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";

type FieldErrors = {
  origin?: string;
  destination?: string;
  date?: string;
};

const stations = ["DAC", "CHT", "SYL", "BHA", "ISH", "RAJ"];

function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

type TrainSearchFormProps = {
  initialOrigin?: string;
  initialDestination?: string;
  initialDate?: string;
};

export function TrainSearchForm({
  initialOrigin = "",
  initialDestination = "",
  initialDate,
}: TrainSearchFormProps = {}) {
  const router = useRouter();
  const today = useMemo(todayInDhaka, []);
  const [origin, setOrigin] = useState(initialOrigin);
  const [destination, setDestination] = useState(initialDestination);
  const [date, setDate] = useState(initialDate || today);
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    const from = origin.trim();
    const to = destination.trim();

    if (from && to && from.toLowerCase() === to.toLowerCase()) {
      nextErrors.destination = "Choose a different arrival station.";
    }
    if (!date) nextErrors.date = "Choose a journey date.";
    else if (date < today) nextErrors.date = "Choose today or a later date.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const params = new URLSearchParams();
    if (from) params.set("origin", from);
    if (to) params.set("destination", to);
    params.set("date", date);
    router.push(`/search?${params.toString()}`);
  };

  const errorList = Object.values(errors).filter(Boolean);

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="search-form-title"
      className="w-full rounded-card border border-rail-border bg-rail-surface p-5 sm:p-6"
    >
      <h2 id="search-form-title" className="sr-only">
        Find trains
      </h2>

      {errorList.length > 0 ? (
        <div
          role="alert"
          className="mb-5 rounded-sm border border-rail-danger bg-rail-surface p-4 text-sm text-rail-danger"
        >
          <p className="font-semibold">Check the details below.</p>
          <ul className="mt-2 list-disc pl-5">
            {errorList.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <datalist id="station-codes">
        {stations.map((code) => (
          <option key={code} value={code} />
        ))}
      </datalist>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="origin" className="text-sm font-semibold text-rail-ink">
            From
          </label>
          <input
            id="origin"
            name="origin"
            list="station-codes"
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
            placeholder="DAC"
            autoComplete="off"
            aria-invalid={Boolean(errors.origin)}
            aria-describedby={errors.origin ? "origin-error" : undefined}
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:outline-none focus:ring-2 focus:ring-rail-green focus:ring-offset-2"
          />
          {errors.origin ? (
            <p id="origin-error" role="alert" className="text-xs text-rail-danger">
              {errors.origin}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="destination" className="text-sm font-semibold text-rail-ink">
            To
          </label>
          <input
            id="destination"
            name="destination"
            list="station-codes"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="CHT"
            autoComplete="off"
            aria-invalid={Boolean(errors.destination)}
            aria-describedby={errors.destination ? "destination-error" : undefined}
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:outline-none focus:ring-2 focus:ring-rail-green focus:ring-offset-2"
          />
          {errors.destination ? (
            <p id="destination-error" role="alert" className="text-xs text-rail-danger">
              {errors.destination}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:col-span-2">
          <label htmlFor="journey-date" className="text-sm font-semibold text-rail-ink">
            Journey date
          </label>
          <input
            id="journey-date"
            name="date"
            type="date"
            value={date}
            min={today}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? "date-error" : "date-timezone"}
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink focus:border-rail-green focus:outline-none focus:ring-2 focus:ring-rail-green focus:ring-offset-2"
          />
          {errors.date ? (
            <p id="date-error" role="alert" className="text-xs text-rail-danger">
              {errors.date}
            </p>
          ) : (
            <p id="date-timezone" className="text-xs text-rail-muted">
              All times in Asia/Dhaka (UTC+06:00)
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-rail-green px-6 font-semibold text-white transition-colors hover:bg-rail-green/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2"
        >
          Find trains
        </button>
        <p className="text-xs text-rail-muted">
          Fares shown in BDT, informational only — no payment is taken.
        </p>
      </div>
    </form>
  );
}
