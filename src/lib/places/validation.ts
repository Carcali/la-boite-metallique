import { z } from "zod";

import type { Place } from "@/db/schema/places";
import { readText } from "@/lib/validation";

/** The form's fields, as typed (always strings). */
export type PlaceFormValues = {
  name: string;
  city: string;
  country: string;
  latitude: string;
  longitude: string;
};

export type PlaceFormState = {
  errors?: Partial<Record<keyof PlaceFormValues, string[]>>;
  /** Error about the whole form (place deleted meanwhile…). */
  formError?: string;
  /** Values to show again after a validation error. */
  values?: PlaceFormValues;
};

const NAME_MAX_LENGTH = 200;
const TEXT_MAX_LENGTH = 100;

/** Optional text: trimmed, and an empty field becomes null. */
function optionalText(label: string) {
  return z
    .string()
    .trim()
    .max(TEXT_MAX_LENGTH, `${label} : ${TEXT_MAX_LENGTH} caractères maximum.`)
    .transform((value) => (value === "" ? null : value));
}

/** Optional decimal number, typed with a comma or a dot ("45,76" or "45.76"). */
function optionalCoordinate(min: number, max: number, message: string) {
  return z
    .string()
    .trim()
    .transform((value, context) => {
      if (value === "") return null;
      const number = Number(value.replace(",", "."));
      if (!Number.isFinite(number) || number < min || number > max) {
        context.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return number;
    });
}

export const placeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Saisissez le nom du lieu.")
      .max(NAME_MAX_LENGTH, `Le nom : ${NAME_MAX_LENGTH} caractères maximum.`),
    city: optionalText("La ville"),
    country: optionalText("Le pays"),
    latitude: optionalCoordinate(
      -90,
      90,
      "Saisissez une latitude entre -90 et 90 (ex. 45,764).",
    ),
    longitude: optionalCoordinate(
      -180,
      180,
      "Saisissez une longitude entre -180 et 180 (ex. 4,836).",
    ),
  })
  // A position needs both coordinates (same rule as the database).
  .superRefine((place, context) => {
    if (place.latitude !== null && place.longitude === null) {
      context.addIssue({
        code: "custom",
        message: "Saisissez aussi la longitude, ou videz la latitude.",
        path: ["longitude"],
      });
    }
    if (place.longitude !== null && place.latitude === null) {
      context.addIssue({
        code: "custom",
        message: "Saisissez aussi la latitude, ou videz la longitude.",
        path: ["latitude"],
      });
    }
  });

export type PlaceInput = z.infer<typeof placeSchema>;

export function readPlaceForm(formData: FormData): PlaceFormValues {
  return {
    name: readText(formData, "name"),
    city: readText(formData, "city"),
    country: readText(formData, "country"),
    latitude: readText(formData, "latitude"),
    longitude: readText(formData, "longitude"),
  };
}

/** Fills in the edit form from a stored place (decimals with a comma). */
export function toPlaceFormValues(place: Place): PlaceFormValues {
  const decimal = (value: number | null) =>
    value === null ? "" : String(value).replace(".", ",");
  return {
    name: place.name,
    city: place.city ?? "",
    country: place.country ?? "",
    latitude: decimal(place.latitude),
    longitude: decimal(place.longitude),
  };
}
