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
import {
  loadToposIndexData,
  type ToposIndexData,
} from "~/lib/cragIndex.server";
import { getDB } from "~/lib/db";
import { useUiSurface } from "~/lib/hooks/useUiSurface";
import type { Crag, User } from "~/lib/models";
import { publicPageMeta } from "~/lib/seo";
import { slugifyUnique } from "~/lib/slug";
import type { UiRouteHandle } from "~/lib/uiFlags";
import { ToposIndexView } from "~/ui/features/topos/ToposIndexView";

export const handle: UiRouteHandle = {
  uiSurface: "topos",
};

interface LoaderData extends ToposIndexData {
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
  const [indexData, user] = await Promise.all([
    loadToposIndexData(context),
    getAuthenticator(context).isAuthenticated(request),
  ]);

  return { ...indexData, user };
};

export const meta: MetaFunction<typeof loader> = () => {
  return publicPageMeta({
    titlePhrase: "Topos and crags",
    description:
      "Browse climbing crags and downloadable topos on an interactive map. TABVAR supports Alberta's climbing community with routes, sectors, and community issue reporting.",
    pathname: "/topos",
  });
};

export default function RoutesIndex() {
  const { crags, datedRoutes, availableYears, user } =
    useLoaderData<LoaderData>();
  const useV2 = useUiSurface("topos");

  if (useV2) {
    return (
      <ToposIndexView
        crags={crags}
        datedRoutes={datedRoutes}
        availableYears={availableYears}
      />
    );
  }

  return <ToposIndexLegacy crags={crags as unknown as Crag[]} user={user} />;
}
