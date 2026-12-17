import "server-only";

import { asc, sql } from "drizzle-orm";

import { db } from "@/db";
import { people } from "@/db/schema/people";
import { relationships } from "@/db/schema/relationships";

import type { TreeLink, TreePerson } from "./chart-data";

/**
 * Every person and every family link: the tree is drawn in the browser from
 * all of them (a family is a few hundred records at most). Oldest first, so
 * that ties in pickDefaultPersonId() go to the oldest.
 */
export async function getTreeData(): Promise<{
  people: TreePerson[];
  links: TreeLink[];
}> {
  const [peopleRows, links] = await Promise.all([
    db
      .select({
        id: people.id,
        firstName: people.firstName,
        lastName: people.lastName,
        birthName: people.birthName,
        sex: people.sex,
        birthDateStart: people.birthDateStart,
        birthDatePrecision: people.birthDatePrecision,
        deathDateStart: people.deathDateStart,
        deathDatePrecision: people.deathDatePrecision,
      })
      .from(people)
      .orderBy(sql`${people.birthDateStart} asc nulls last`, asc(people.id)),
    db
      .select({
        personAId: relationships.personAId,
        personBId: relationships.personBId,
        type: relationships.type,
      })
      .from(relationships),
  ]);
  return { people: peopleRows, links };
}
