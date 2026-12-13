import { describe, expect, it } from "vitest";

import type { Place } from "@/db/schema/places";

import {
  placeSchema,
  readPlaceForm,
  toPlaceFormValues,
  type PlaceFormValues,
} from "./validation";

const empty: PlaceFormValues = {
  name: "",
  city: "",
  country: "",
  latitude: "",
  longitude: "",
};

function parse(values: Partial<PlaceFormValues>) {
  return placeSchema.safeParse({ ...empty, ...values });
}

function errorsOf(values: Partial<PlaceFormValues>) {
  const result = parse(values);
  return result.error?.issues.map((issue) => issue.path.join("."));
}

describe("placeSchema", () => {
  it("needs a name only, and turns empty fields into null", () => {
    expect(parse({ name: "  Église Saint-Nizier  " }).data).toEqual({
      name: "Église Saint-Nizier",
      city: null,
      country: null,
      latitude: null,
      longitude: null,
    });
  });

  it("refuses a missing name", () => {
    expect(errorsOf({ name: "   " })).toEqual(["name"]);
  });

  it("keeps city and country, trimmed", () => {
    expect(
      parse({ name: "Mairie", city: " Lyon ", country: "France" }).data,
    ).toMatchObject({ city: "Lyon", country: "France" });
  });

  it("refuses too long texts", () => {
    expect(errorsOf({ name: "a".repeat(201) })).toEqual(["name"]);
    expect(errorsOf({ name: "Mairie", city: "a".repeat(101) })).toEqual([
      "city",
    ]);
  });

  it.each([
    ["45,764", "4,836", 45.764, 4.836],
    ["45.764", "4.836", 45.764, 4.836],
    ["-33,8688", "151,2093", -33.8688, 151.2093],
    ["90", "-180", 90, -180],
  ])("reads the coordinates %s ; %s", (latitude, longitude, lat, lng) => {
    expect(parse({ name: "Lieu", latitude, longitude }).data).toMatchObject({
      latitude: lat,
      longitude: lng,
    });
  });

  it.each([
    ["91", "0", "latitude"],
    ["0", "181", "longitude"],
    ["abc", "4", "latitude"],
    ["45,7,6", "4", "latitude"],
  ])("refuses %s ; %s", (latitude, longitude, field) => {
    expect(errorsOf({ name: "Lieu", latitude, longitude })).toEqual([field]);
  });

  it("needs both coordinates or none", () => {
    expect(errorsOf({ name: "Lieu", latitude: "45" })).toEqual(["longitude"]);
    expect(errorsOf({ name: "Lieu", longitude: "4" })).toEqual(["latitude"]);
  });
});

describe("readPlaceForm", () => {
  it("reads every field, missing ones as empty strings", () => {
    const formData = new FormData();
    formData.set("name", "Mairie");
    formData.set("latitude", "45,7");
    expect(readPlaceForm(formData)).toEqual({
      ...empty,
      name: "Mairie",
      latitude: "45,7",
    });
  });
});

describe("toPlaceFormValues", () => {
  it("fills in the form, with decimal commas", () => {
    const place: Place = {
      id: 1,
      name: "Mairie",
      city: "Lyon",
      country: null,
      latitude: 45.764,
      longitude: 4.836,
      createdAt: new Date(),
    };
    expect(toPlaceFormValues(place)).toEqual({
      name: "Mairie",
      city: "Lyon",
      country: "",
      latitude: "45,764",
      longitude: "4,836",
    });
  });
});
