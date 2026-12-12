import { getSupportAppsCatalog } from "./apps-catalog";
import { getSupportCollections, isMongoConfigured } from "./mongodb";
import { serializeIncident } from "./ticket-serializer";
import type {
  IncidentImpact,
  ServiceHealthItem,
  SupportIncidentDTO,
} from "./types";

const IMPACT_RANK: Record<IncidentImpact, number> = {
  operational: 0,
  maintenance: 1,
  degraded: 2,
  outage: 3,
};

export async function getEcosystemStatusSnapshot(): Promise<{
  overallStatus: IncidentImpact;
  services: ServiceHealthItem[];
  activeIncidents: SupportIncidentDTO[];
  pastIncidents: SupportIncidentDTO[];
}> {
  const apps = (await getSupportAppsCatalog(false)).filter(
    (a) => a.slug !== "general"
  );

  let activeIncidents: SupportIncidentDTO[] = [];
  let pastIncidents: SupportIncidentDTO[] = [];

  if (isMongoConfigured()) {
    try {
      const { incidents } = await getSupportCollections();
      const [activeDocs, pastDocs] = await Promise.all([
        incidents
          .find({ status: { $ne: "resolved" } })
          .sort({ updatedAt: -1 })
          .limit(20)
          .toArray(),
        incidents
          .find({ status: "resolved" })
          .sort({ resolvedAt: -1, updatedAt: -1 })
          .limit(20)
          .toArray(),
      ]);
      activeIncidents = activeDocs.map(serializeIncident);
      pastIncidents = pastDocs.map(serializeIncident);
    } catch {
      /* gracefully report operational if DB is unreachable */
    }
  }

  let overallStatus: IncidentImpact = "operational";
  for (const inc of activeIncidents) {
    if (IMPACT_RANK[inc.impact] > IMPACT_RANK[overallStatus]) {
      overallStatus = inc.impact;
    }
  }

  const services: ServiceHealthItem[] = apps.map((app) => {
    const affecting = activeIncidents.filter(
      (inc) => inc.appSlug === app.slug || inc.appSlug === "general"
    );
    let status: IncidentImpact = "operational";
    let activeIncidentTitle: string | null = null;
    for (const inc of affecting) {
      if (IMPACT_RANK[inc.impact] > IMPACT_RANK[status]) {
        status = inc.impact;
        activeIncidentTitle = inc.title;
      }
    }
    return {
      slug: app.slug,
      name: app.name,
      href: app.href,
      accent: app.accent,
      badge: app.badge,
      status,
      activeIncidentTitle,
    };
  });

  return {
    overallStatus,
    services,
    activeIncidents,
    pastIncidents,
  };
}
