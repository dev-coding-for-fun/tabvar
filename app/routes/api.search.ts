import type { LoaderFunctionArgs } from 'react-router';
import { data } from 'react-router';
import { sql } from 'kysely';
import { getDB } from '~/lib/db';
import type { RouteSearchResults } from '~/lib/models';

const ALLOWED_CORS_ORIGINS = new Set([
    'https://tabvar.org',
    'https://www.tabvar.org',
]);

function getCorsHeaders(request: Request, environment?: string): HeadersInit | undefined {
    const origin = request.headers.get('Origin');
    if (!origin) return undefined;

    const isAllowedProd = ALLOWED_CORS_ORIGINS.has(origin);
    const isAllowedDev =
        environment !== 'production' &&
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

    if (!isAllowedProd && !isAllowedDev) return undefined;

    return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Vary': 'Origin',
    };
}

export const loader = async ({ request, context }: LoaderFunctionArgs) => {
    const corsHeaders = getCorsHeaders(request, context.cloudflare.env.ENVIRONMENT);
    const respond = <T,>(payload: T, status?: number) => {
        if (status !== undefined || corsHeaders) {
            return data(payload, {
                ...(status !== undefined ? { status } : {}),
                ...(corsHeaders ? { headers: corsHeaders } : {}),
            });
        }
        return payload;
    };

    const url = new URL(request.url);
    const searchMode = url.searchParams.get('searchMode') || 'global';
    const limit: number = Number(url.searchParams.get('limit')) || 10;
    const query = url.searchParams.get('query')?.replace(/[^a-zA-Z0-9\s]/g, '').trim() || null;
    if (!query) {
        return respond({ error: 'parameter <query> is required' }, 400);
    }
    const db = getDB(context);

    let results: RouteSearchResults[] = [];
    switch (searchMode) {
        case 'allObjects':
            results = await db.selectFrom('route_search')
                .distinct()
                .where(sql`route_search`, 'match', `crag_name:${query}*`)
                .select([
                    sql<number>`NULL`.as('routeId'),
                    sql<number>`NULL`.as('sectorId'),
                    sql<number>`crag_id`.as('cragId'),
                    sql<string | null>`(SELECT slug FROM crag WHERE crag.id = crag_id)`.as('cragSlug'),
                    sql<string>`'crag'`.as('type'),
                    sql<string>`NULL`.as('routeName'),
                    sql<string>`NULL`.as('routeAltNames'),
                    sql<string>`NULL`.as('sectorName'),
                    sql<string>`crag_name`.as('cragName'),
                    sql<string>`NULL`.as('gradeYds'),
                    sql<string>`NULL`.as('boltCount'),
                    sql<string>`NULL`.as('pitchCount')
                ])
                .unionAll(
                    db.selectFrom('route_search')
                        .distinct()
                        .where(sql`route_search`, 'match', `sector_name:${query}*`)
                        .select([
                            sql<number>`NULL`.as('routeId'),
                            sql<number>`sector_id`.as('sectorId'),
                            sql<number>`crag_id`.as('cragId'),
                            sql<string | null>`(SELECT slug FROM crag WHERE crag.id = crag_id)`.as('cragSlug'),
                            sql<string>`'sector'`.as('type'),
                            sql<string>`NULL`.as('routeName'),
                            sql<string>`NULL`.as('routeAltNames'),
                            sql<string>`sector_name`.as('sectorName'),
                            sql<string>`crag_name`.as('cragName'),
                            sql<string>`NULL`.as('gradeYds'),
                            sql<string>`NULL`.as('boltCount'),
                            sql<string>`NULL`.as('pitchCount')
                        ])
                )
                .unionAll(
                    db.selectFrom('route_search')
                        .where(sql`route_search`, 'match', `name:${query}*`)
                        .select([
                            sql<number>`rowid`.as('routeId'),
                            sql<number>`sector_id`.as('sectorId'),
                            sql<number>`crag_id`.as('cragId'),
                            sql<string | null>`(SELECT slug FROM crag WHERE crag.id = crag_id)`.as('cragSlug'),
                            sql<string>`'route'`.as('type'),
                            sql<string>`name`.as('routeName'),
                            sql<string>`alt_names`.as('routeAltNames'),
                            sql<string>`sector_name`.as('sectorName'),
                            sql<string>`crag_name`.as('cragName'),
                            sql<string>`grade_yds`.as('gradeYds'),
                            sql<string>`bolt_count`.as('boltCount'),
                            sql<string>`pitch_count`.as('pitchCount')
                        ])
                )
                .limit(limit)
                .execute();
            return respond(results);
        case 'routesOnly':
            results = await db.selectFrom('route_search')
                .where(sql`route_search`, 'match', `name:${query}*`)
                .select([
                    sql<number>`rowid`.as('routeId'),
                    sql<number>`sector_id`.as('sectorId'),
                    sql<number>`crag_id`.as('cragId'),
                    sql<string | null>`(SELECT slug FROM crag WHERE crag.id = crag_id)`.as('cragSlug'),
                    sql<string>`name`.as('routeName'),
                    sql<string>`alt_names`.as('routeAltNames'),
                    sql<string>`'route'`.as('type'),
                    sql<string>`sector_name`.as('sectorName'),
                    sql<string>`crag_name`.as('cragName'),
                    sql<string>`grade_yds`.as('gradeYds'),
                    sql<string>`bolt_count`.as('boltCount'),
                    sql<string>`pitch_count`.as('pitchCount')
                ])
                .orderBy(sql`rank`)
                .limit(limit)
                .execute();
            return respond(results);

        case 'global':
            results = await db.selectFrom('route_search')
                .where(sql`route_search`, 'match', `"${query}" *`)
                .select([
                    sql<number>`rowid`.as('routeId'),
                    sql<number>`sector_id`.as('sectorId'),
                    sql<number>`crag_id`.as('cragId'),
                    sql<string | null>`(SELECT slug FROM crag WHERE crag.id = crag_id)`.as('cragSlug'),
                    sql<string>`name`.as('routeName'),
                    sql<string>`alt_names`.as('routeAltNames'),
                    sql<string>`'route'`.as('type'),
                    sql<string>`sector_name`.as('sectorName'),
                    sql<string>`crag_name`.as('cragName'),
                    sql<string>`grade_yds`.as('gradeYds'),
                    sql<string>`bolt_count`.as('boltCount'),
                    sql<string>`pitch_count`.as('pitchCount')
                ])
                .orderBy(sql`rank`)
                .limit(limit)
                .execute();
            return respond(results);
        default:
            return respond({ error: 'optional parameter <searchMode> must be one of: allObjects, routesOnly, or global (default)' }, 400);
    }
};
