import {
  type ActionFunction,
  type LoaderFunction,
  type MetaFunction,
  data,
  useLoaderData,
} from "react-router";
import { ToposIndexLegacy } from "~/legacy/views/ToposIndexLegacy";
import { auditedWrite } from "~/lib/audit.server";
import { getAuthenticator } from "~/lib/auth.server";
import { getDB } from "~/lib/db";
import { useUiSurface } from "~/lib/hooks/useUiSurface";
import type { Crag, User } from "~/lib/models";
import { publicPageMeta } from "~/lib/seo";
import { slugifyUnique } from "~/lib/slug";
import type { UiRouteHandle } from "~/lib/uiFlags";
import { ToposPlaceholder } from "~/ui/features/topos/ToposPlaceholder";

export const handle: UiRouteHandle = {
  uiSurface: "topos",
};

interface LoaderData {
  crags: Crag[];
  user: User | null;
}

export const action: ActionFunction = async ({ context, request }) => {
  const user = await getAuthenticator(context).isAuthenticated(request);
  if (!user || (user.role !== "admin" && user.role !== "super")) {
    return data({ error: "Unauthorized" }, { status: 403 });
  }

  const formData = await request.formData();
  const action = formData.get("action")?.toString();

  switch (action) {
    case "create_crag": {
      const name = formData.get("name")?.toString();
      if (!name) {
        return data({ error: "Name is required" }, { status: 400 });
      }

      const db = getDB(context);
      const slug = await slugifyUnique(db, name);
      const newCrag = await auditedWrite(context, {
        author: user,
        source: "web",
        entity: "crag",
        ids: [],
        write: () =>
          db
            .insertInto("crag")
            .values({
              name,
              slug,
              latitude: null,
              longitude: null,
              created_at: new Date().toISOString(),
            })
            .returning(["id", "name", "slug", "latitude", "longitude"])
            .executeTakeFirst(),
        createdIds: (crag) => (crag ? [crag.id] : []),
      });

      return data({ success: true, crag: newCrag });
    }

    case "update_position": {
      const cragId = formData.get("cragId");
      const latitude = formData.get("latitude");
      const longitude = formData.get("longitude");

      if (!cragId || !latitude || !longitude) {
        return data({ error: "Missing required fields" }, { status: 400 });
      }

      const db = getDB(context);
      await auditedWrite(context, {
        author: user,
        source: "web",
        entity: "crag",
        ids: [Number(cragId)],
        write: () =>
          db
            .updateTable("crag")
            .set({
              latitude: Number(latitude),
              longitude: Number(longitude),
            })
            .where("id", "=", Number(cragId))
            .execute(),
      });

      return data({ success: true });
    }

    default:
      return data({ error: `Unknown action: ${action}` }, { status: 400 });
  }
};

export const loader: LoaderFunction = async ({ context, request }) => {
  const db = getDB(context);
  const crags = await db
    .selectFrom("crag")
    .select(["id", "name", "slug", "latitude", "longitude"])
    .orderBy("name", "asc")
    .execute();

  const user = await getAuthenticator(context).isAuthenticated(request);

  return { crags, user };
};

export const meta: MetaFunction<typeof loader> = () => {
  return publicPageMeta({
    titlePhrase: "Topos and crags",
    description:
      "Browse climbing crags and topos on an interactive map. TABVAR supports Alberta's climbing community with routes, sectors, and community issue reporting.",
    pathname: "/topos",
  });
};

export default function RoutesIndex() {
  const { crags, user } = useLoaderData<LoaderData>();
  const useV2 = useUiSurface("topos");

  if (useV2) {
    return (
      <ToposPlaceholder
        title="Climbing Areas (v2)"
        phaseLabel="Phase 1.2 · Upcoming"
        summary={`New shell is active (${crags.length} crags loaded). The rebuilt /topos map and crag directory will be built in Phase 1.2.`}
      />
    );
  }

  return <ToposIndexLegacy crags={crags} user={user} />;
}
