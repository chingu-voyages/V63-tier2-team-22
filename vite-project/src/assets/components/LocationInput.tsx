import { useId, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import { MapPin } from "lucide-react";

import {
  NEARBY_MILES,
  cityLabel,
  findCity,
  normalizeText,
  suggestCities,
  type City,
} from "../../lib/localArea";

type LocationInputProps = {
  value: string;
  onChange: (value: string) => void;
  className: string;
  placeholder?: string;
};

// The part of the location being typed: after the last comma ("Venue, Los An" → "Los An")
const typedPart = (value: string) => value.slice(value.lastIndexOf(",") + 1).trim();

// Location field that suggests US cities as you type the city part, and shows
// which city it recognized (nearby past attendees are emailed from that).
export default function LocationInput({
  value,
  onChange,
  className,
  placeholder,
}: LocationInputProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const suggestions = useMemo(() => {
    const parts = value.split(",");
    // Already has a city before the last part (e.g. typing the state after
    // "Los Angeles, "): nothing to suggest
    const before = parts.length > 1 ? parts[parts.length - 2] : "";
    if (before && suggestCities(before, 1).some((c) => normalizeText(c.name) === normalizeText(before))) {
      return [];
    }
    return suggestCities(typedPart(value));
  }, [value]);

  const recognized = findCity(value);
  const showList = open && suggestions.length > 0;

  const choose = (city: City) => {
    const comma = value.lastIndexOf(",");
    const prefix = comma === -1 ? "" : `${value.slice(0, comma).trim()}, `;
    onChange(`${prefix}${cityLabel(city)}`);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showList) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter") {
      e.preventDefault(); // pick the city instead of submitting the form
      choose(suggestions[Math.min(active, suggestions.length - 1)]);
    } else if (e.key === "Escape") {
      // Close the list, not the whole modal
      e.preventDefault();
      e.nativeEvent.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        placeholder={placeholder}
        className={className}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
      />

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
        >
          {suggestions.map((city, i) => (
            <li
              key={cityLabel(city)}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown, so the input doesn't lose focus (and close the list) first
              onMouseDown={(e) => {
                e.preventDefault();
                choose(city);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm ${
                i === active ? "bg-violet-50 text-violet-800" : "text-gray-800"
              }`}
            >
              <MapPin className="h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />
              {city.name}, <span className="text-gray-500">{city.state}</span>
            </li>
          ))}
        </ul>
      )}

      {value.trim() &&
        (recognized ? (
          <span className="mt-1 flex items-center gap-1 text-xs text-green-700">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {cityLabel(recognized)} · local fans within {NEARBY_MILES} miles get emailed about
            new shows here
          </span>
        ) : (
          <span className="mt-1 block text-xs text-gray-500">
            Add the city (e.g. "Riverside Arena, Austin, TX") so nearby fans can be emailed.
          </span>
        ))}
    </div>
  );
}
