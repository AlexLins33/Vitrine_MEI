import { cacheLife } from "next/cache";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { neighborhoods, categories } from "@/db/schema";

export async function getCachedNeighborhoods() {
  "use cache";
  cacheLife("hours");

  return db
    .select({
      id: neighborhoods.id,
      name: neighborhoods.name,
      slug: neighborhoods.slug,
      zone: neighborhoods.zone,
    })
    .from(neighborhoods)
    .orderBy(asc(neighborhoods.name));
}

export async function getCachedCategories() {
  "use cache";
  cacheLife("hours");

  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      icon: categories.icon,
    })
    .from(categories)
    .orderBy(asc(categories.name));
}