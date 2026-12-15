import {
  type ActionFunctionArgs,
  type LoaderFunction,
  type MetaFunction,
  redirect,
  useLoaderData,
} from "react-router";
import { CragPageLegacy } from "~/legacy/views/CragPageLegacy";
import { auditedWrite, type AuditEntity } from "~/lib/audit.server";
import { getAuthenticator, requireUser } from "~/lib/auth.server";
import { PERMISSION_ERROR } from "~/lib/constants";
import { deleteCrag, loadCragById, loadCragBySlug } from "~/lib/crag.server";
import { getDB } from "~/lib/db";
import { useUiSurface } from "~/lib/hooks/useUiSurface";
import type { Crag, Route, User } from "~/lib/models";
import {
  createRoute,
  deleteRoute,
  updateRoute,
  updateRouteOrder,
} from "~/lib/route.server";
import {
  createSector,
  deleteSector,
  updateSectorName,
  updateSectorNotes,
} from "~/lib/sector.server";
import { cragMetaDescription, pageTitle, publicPageMeta } from "~/lib/seo";
import type { UiRouteHandle } from "~/lib/uiFlags";
import { ToposPlaceholder } from "~/ui/features/topos/ToposPlaceholder";

export const handle: UiRouteHandle = {
  uiSurface: "topos",
};

interface ActionResponse {
  success: boolean;
  error?: string;
}

type CragPageData = { crag: Crag; user: User | null };

export const loader: LoaderFunction = async ({
  params,
  context,
  request,
}): Promise<CragPageData> => {
  const cragParam = params.crag ?? "";
  const user = await getAuthenticator(context).isAuthenticated(request);

  if (!cragParam) {
    throw new Response("Crag identifier is required", { status: 400 });
  }

  try {
    let crag: Crag;

    if (/^\d+$/.test(cragParam)) {
      const cragId = parseInt(cragParam, 10);
      const db = getDB(context);
      const cragAlias = await db
        .selectFrom("crag")
        .select("slug")
        .where("id", "=", cragId)
        .executeTakeFirst();

      if (cragAlias?.slug) {
        const url = new URL(request.url);
        throw redirect(`/topos/${cragAlias.slug}${url.search}`, 301);
      }

      crag = await loadCragById(context, cragId);
    } else {
      crag = await loadCragBySlug(context, cragParam);
    }

    // Bring any untitled sectors to the top
    const untitledSectors = crag.sectors
      ?.filter((sector) => sector.name?.startsWith("Untitled Sector"))
      .sort((a, b) => (a.name > b.name ? 1 : -1));
    const otherSectors = crag.sectors?.filter(
      (sector) => sector.name !== "Untitled Sector"
    );
    const sortedSectors = [...(untitledSectors || []), ...(otherSectors || [])];

    return { crag: { ...crag, sectors: sortedSectors }, user };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    throw new Response("Crag not found", { status: 404 });
  }
};

export const meta: MetaFunction<typeof loader> = (args) => {
  const data = args.loaderData as CragPageData | undefined;
  if (!data?.crag) {
    return [
      { title: pageTitle("Topos") },
      { name: "description", content: "Crag not found." },
    ];
  }
  const { crag } = data;
  const pathname = `/topos/${crag.slug ?? crag.id}`;
  return publicPageMeta({
    titlePhrase: crag.name,
    description: cragMetaDescription(crag),
    pathname,
  });
};

export const action = async (args: ActionFunctionArgs) => {
  const user = await requireUser(args);
  const { request, context } = args;
  if (user.role !== "admin" && user.role !== "super") {
    return { error: PERMISSION_ERROR };
  }

  const formData = await request.formData();
  const action = formData.get("action");

  const audited = <T extends ActionResponse>(
    entity: AuditEntity,
    ids: number[],
    write: () => Promise<T>,
    createdIds?: (result: T) => number[]
  ) =>
    auditedWrite(context, {
      author: user,
      source: "web",
      entity,
      ids,
      write,
      succeeded: (result) => result.success,
      createdIds,
    });

  switch (action) {
    case "create_sector": {
      const cragId = formData.get("cragId")?.toString();
      const name = formData.get("name")?.toString() ?? "Untitled Sector";

      if (!cragId) {
        return { success: false, error: "Sector must be associated with a crag" };
      }

      return await audited(
        "sector",
        [],
        () => createSector(context, parseInt(cragId), name),
        (result) => (result.sector ? [result.sector.id] : [])
      );
    }

    case "update_sector_name": {
      const sectorId = formData.get("sectorId")?.toString();
      const name = formData.get("name")?.toString();

      if (!sectorId || !name) {
        return { success: false, error: "Missing required fields" };
      }

      return await audited("sector", [parseInt(sectorId)], () =>
        updateSectorName(context, parseInt(sectorId), name)
      );
    }

    case "move_sector": {
      const sectorId = formData.get("sectorId")?.toString();
      const targetCragId = formData.get("targetCragId")?.toString();

      if (!sectorId || !targetCragId) {
        return { success: false, error: "Missing required fields" };
      }

      const db = getDB(context);
      return await audited("sector", [parseInt(sectorId)], async () => {
        await db
          .updateTable("sector")
          .set({ crag_id: parseInt(targetCragId) })
          .where("id", "=", parseInt(sectorId))
          .execute();
        return { success: true };
      });
    }

    case "update_crag_name": {
      const cragId = formData.get("cragId")?.toString();
      const name = formData.get("name")?.toString();

      if (!cragId || !name) {
        return { success: false, error: "Missing required fields" };
      }

      const db = getDB(context);
      return await audited("crag", [parseInt(cragId)], async () => {
        await db
          .updateTable("crag")
          .set({ name })
          .where("id", "=", parseInt(cragId))
          .execute();
        return { success: true };
      });
    }

    case "update_crag_notes": {
      const cragId = Number(formData.get("cragId")) ?? null;
      const notes = formData.get("notes")?.toString() || null;

      if (!cragId) {
        return { success: false, error: "Crag ID is required" };
      }

      const db = getDB(context);
      return await audited("crag", [cragId], async () => {
        try {
          await db
            .updateTable("crag")
            .set({ notes })
            .where("id", "=", cragId)
            .executeTakeFirstOrThrow();
          return { success: true };
        } catch (error: any) {
          console.error("Error updating crag notes:", error);
          return {
            success: false,
            error: error.message || "Failed to update crag notes",
          };
        }
      });
    }

    case "update_sector_notes": {
      if (user.role !== "admin" && user.role !== "super") {
        return { success: false, error: PERMISSION_ERROR };
      }
      const sectorId = Number(formData.get("sectorId")) ?? null;
      const notes = formData.get("notes")?.toString() || null;

      if (!sectorId) {
        return { success: false, error: "Sector ID is required" };
      }
      return await audited("sector", [sectorId], () =>
        updateSectorNotes(context, sectorId, notes)
      );
    }

    case "delete_sector": {
      const sectorId = Number(formData.get("sectorId")) ?? null;
      return await audited("sector", [sectorId], () => deleteSector(context, sectorId));
    }

    case "create_route": {
      const sectorId = Number(formData.get("sectorId")) ?? null;
      const name = formData.get("name")?.toString();
      const gradeYds = formData.get("gradeYds")?.toString();
      const climbStyle = formData.get("climbStyle")?.toString();
      const boltCount = Number(formData.get("boltCount")) ?? null;
      const routeLength = Number(formData.get("routeLength")) ?? null;
      const firstAscentBy = formData.get("firstAscentBy")?.toString() || null;
      const pitchCount = Number(formData.get("pitchCount")) ?? null;
      const parsedYear = Number(formData.get("year"));
      const year =
        typeof parsedYear === "number" && !isNaN(parsedYear) && parsedYear > 0
          ? parsedYear
          : null;
      const notes = formData.get("notes")?.toString() || null;

      const newRoute: Partial<Route> = {
        sectorId,
        name,
        gradeYds,
        climbStyle,
        boltCount,
        routeLength,
        firstAscentBy,
        pitchCount,
        year,
        notes,
      };

      return await audited(
        "route",
        [],
        () => createRoute(context, newRoute),
        (result) => (result.id ? [result.id] : [])
      );
    }

    case "update_route": {
      const routeId = Number(formData.get("routeId")) ?? null;
      const name = formData.get("name")?.toString();
      const gradeYds = formData.get("gradeYds")?.toString();
      const climbStyle = formData.get("climbStyle")?.toString();
      const boltCount = formData.get("boltCount")
        ? Number(formData.get("boltCount"))
        : null;
      const routeLength = formData.get("routeLength")
        ? Number(formData.get("routeLength"))
        : null;
      const firstAscentBy = formData.get("firstAscentBy")?.toString() || null;
      const pitchCount = formData.get("pitchCount")
        ? Number(formData.get("pitchCount"))
        : null;
      const parsedYear = Number(formData.get("year"));
      const year =
        typeof parsedYear === "number" && !isNaN(parsedYear) && parsedYear > 0
          ? parsedYear
          : null;
      const notes = formData.get("notes")?.toString() || null;

      const updatedRoute: Partial<Route> = {
        id: routeId,
        name,
        gradeYds,
        climbStyle,
        boltCount,
        routeLength,
        firstAscentBy,
        pitchCount,
        year,
        notes,
      };

      return await audited("route", [routeId], () => updateRoute(context, updatedRoute));
    }

    case "move_route": {
      const routeId = Number(formData.get("routeId")) ?? null;
      const destinationSectorId = Number(formData.get("destinationSectorId")) ?? null;

      if (!routeId || !destinationSectorId) {
        return { success: false, error: "Missing required fields for route move" };
      }

      const db = getDB(context);
      return await audited("route", [routeId], async () => {
        try {
          await db
            .updateTable("route")
            .set({ sector_id: destinationSectorId })
            .where("id", "=", routeId)
            .executeTakeFirstOrThrow();
          return { success: true };
        } catch (error: any) {
          console.error("Error moving route:", error);
          return {
            success: false,
            error: error.message || "Failed to move route",
          };
        }
      });
    }

    case "update_route_order": {
      const sectorId = Number(formData.get("sectorId")) ?? null;
      const routesData: { id: number; sortOrder: number }[] = JSON.parse(
        formData.get("routes")?.toString() ?? "[]"
      );

      return await audited(
        "route",
        routesData.map((route) => route.id),
        () => updateRouteOrder(context, sectorId, routesData)
      );
    }

    case "delete_route": {
      const routeId = Number(formData.get("routeId")) ?? null;
      return await audited("route", [routeId], () => deleteRoute(context, routeId));
    }

    case "update_sector_order": {
      const sectorsData: { id: number; sortOrder: number }[] = JSON.parse(
        formData.get("sectors")?.toString() ?? "[]"
      );
      const db = getDB(context);

      return await audited(
        "sector",
        sectorsData.map((sector) => sector.id),
        async () => {
          await db.transaction().execute(async (trx) => {
            for (const sector of sectorsData) {
              await trx
                .updateTable("sector")
                .set({ sort_order: sector.sortOrder })
                .where("id", "=", sector.id)
                .execute();
            }
          });
          return { success: true };
        }
      );
    }

    case "delete_crag": {
      const cragId = Number(formData.get("cragId")) ?? null;

      const result = await audited("crag", [cragId], () => deleteCrag(context, cragId));
      if (!result.success) {
        return new Response(result.error, { status: 400 });
      }
      return redirect("/topos");
    }

    default:
      return { success: false, error: `Unknown action: ${action}` };
  }
};

export default function CragPage() {
  const { crag, user } = useLoaderData<CragPageData>();
  const useV2 = useUiSurface("topos");

  if (useV2) {
    return (
      <ToposPlaceholder
        title={crag.name}
        phaseLabel="Phase 1.4 · Upcoming"
        summary={`New shell is active (${crag.sectors?.length ?? 0} sectors loaded). The rebuilt /topos/:crag page will be built in Phase 1.4.`}
      />
    );
  }

  return <CragPageLegacy crag={crag} user={user} />;
}
