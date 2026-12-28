import { QueryTypes } from "sequelize";
import sequelize from "../../database";

const TZ = "America/Sao_Paulo";

export interface OverviewParams {
  companyId: number;
  from: string; // AAAA-MM-DD, no horario de Brasilia
  to: string;
  previousFrom: string;
  previousTo: string;
  queueId: number | null;
  userId: number | null;
}

// Limites do periodo: do inicio de "from" ate o fim de "to"
const range = (column: string, from = ":from", to = ":to") =>
  `${column} >= (CAST(${from} AS date)::timestamp AT TIME ZONE '${TZ}')
   AND ${column} < ((CAST(${to} AS date) + 1)::timestamp AT TIME ZONE '${TZ}')`;

const local = (column: string) => `(${column} AT TIME ZONE '${TZ}')`;

const ticketFilter = `
  AND (CAST(:queueId AS int) IS NULL OR t."queueId" = :queueId)
  AND (CAST(:userId AS int) IS NULL OR t."userId" = :userId)`;

const trackQueue = `COALESCE(tt."queueId", t."queueId")`;
const trackUser = `COALESCE(tt."userId", t."userId")`;
const finishedAt = `COALESCE(tt."closedAt", tt."finishedAt")`;

const trackFilter = `
  AND (CAST(:queueId AS int) IS NULL OR ${trackQueue} = :queueId)
  AND (CAST(:userId AS int) IS NULL OR ${trackUser} = :userId)`;

// Atendimentos (sem grupos): alguem assumiu ou o cliente chamou. Envios da
// empresa sem resposta nao contam.
const tracks = `
  FROM "TicketTraking" tt
  JOIN "Tickets" t ON t.id = tt."ticketId"
  WHERE tt."companyId" = :companyId AND t."isGroup" = false ${trackFilter}
    AND (tt."startedAt" IS NOT NULL OR EXISTS (SELECT 1 FROM "Messages" mi
      WHERE mi."ticketId" = t.id AND mi."fromMe" = false))`;

// Mensagens de conversas individuais (sem notas internas)
const messages = `
  FROM "Messages" m
  JOIN "Tickets" t ON t.id = m."ticketId"
  WHERE m."companyId" = :companyId AND t."isGroup" = false
    AND COALESCE(m."isPrivate", false) = false ${ticketFilter}`;

const handleSeconds = `EXTRACT(EPOCH FROM ${finishedAt} - tt."startedAt")`;
const waitSeconds = `EXTRACT(EPOCH FROM tt."startedAt" - tt."createdAt")`;

const DashboardOverviewService = async (params: OverviewParams) => {
  const select = <T = any>(sql: string, extra: object = {}): Promise<T[]> =>
    sequelize.query(sql, {
      replacements: { ...params, ...extra },
      type: QueryTypes.SELECT
    }) as unknown as Promise<T[]>;

  const summary = async (from: string, to: string) => {
    const [row] = await select(
      `SELECT
        (SELECT COUNT(DISTINCT t."contactId")::int ${messages}
          AND m."fromMe" = false AND ${range('m."createdAt"')}) AS "people",
        (SELECT COUNT(DISTINCT t."contactId")::int ${messages}
          AND m."fromMe" = false AND ${range('m."createdAt"')}
          AND t."contactId" IN (SELECT c.id FROM "Contacts" c
            WHERE c."companyId" = :companyId AND ${range('c."createdAt"')})) AS "newContacts",
        (SELECT COUNT(*)::int ${messages}
          AND m."fromMe" = false AND ${range('m."createdAt"')}) AS "received",
        (SELECT COUNT(*)::int ${messages}
          AND m."fromMe" = true AND ${range('m."createdAt"')}) AS "sent",
        (SELECT COUNT(*)::int ${tracks} AND ${range('tt."createdAt"')}) AS "attendances",
        (SELECT COUNT(*)::int ${tracks} AND ${range(finishedAt)}) AS "resolved",
        (SELECT COUNT(*)::int ${tracks} AND tt."startedAt" IS NULL
          AND ${range(finishedAt)}) AS "unattended",
        (SELECT AVG(${handleSeconds})::float ${tracks}
          AND tt."startedAt" IS NOT NULL AND ${range(finishedAt)}) AS "avgHandle",
        (SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ${handleSeconds})::float ${tracks}
          AND tt."startedAt" IS NOT NULL AND ${range(finishedAt)}) AS "medianHandle",
        (SELECT AVG(GREATEST(${waitSeconds}, 0))::float ${tracks}
          AND tt."startedAt" IS NOT NULL AND ${range('tt."startedAt"')}) AS "avgWait"`,
      { from, to }
    );
    return row;
  };

  const [
    current,
    previous,
    [now],
    byDay,
    heatmap,
    byQueue,
    byUser,
    byConnection,
    groups,
    [groupTotals],
    [rating],
    queues,
    users
  ] = await Promise.all([
    summary(params.from, params.to),
    summary(params.previousFrom, params.previousTo),
    select(
      `SELECT
        COUNT(*) FILTER (WHERE t.status = 'open' AND t."isGroup" = false)::int AS "open",
        COUNT(*) FILTER (WHERE t.status = 'pending' AND t."isGroup" = false)::int AS "pending",
        COUNT(*) FILTER (WHERE t.status = 'group')::int AS "groups",
        (SELECT COUNT(*)::int FROM "Users" WHERE "companyId" = :companyId AND online = true) AS "online",
        (SELECT COUNT(*)::int FROM "Users" WHERE "companyId" = :companyId) AS "users"
      FROM "Tickets" t WHERE t."companyId" = :companyId ${ticketFilter}`
    ),
    select(
      `SELECT to_char(d, 'YYYY-MM-DD') AS "day",
        COALESCE(o.total, 0) AS "opened",
        COALESCE(r.total, 0) AS "resolved"
      FROM generate_series(CAST(:from AS date), CAST(:to AS date), interval '1 day') d
      LEFT JOIN (SELECT ${local('tt."createdAt"')}::date AS day, COUNT(*)::int AS total
        ${tracks} AND ${range('tt."createdAt"')} GROUP BY 1) o ON o.day = d::date
      LEFT JOIN (SELECT ${local(finishedAt)}::date AS day, COUNT(*)::int AS total
        ${tracks} AND ${range(finishedAt)} GROUP BY 1) r ON r.day = d::date
      ORDER BY d`
    ),
    select(
      `SELECT EXTRACT(DOW FROM ${local('m."createdAt"')})::int AS "weekday",
        EXTRACT(HOUR FROM ${local('m."createdAt"')})::int AS "hour",
        COUNT(*)::int AS "total"
      ${messages} AND m."fromMe" = false AND ${range('m."createdAt"')}
      GROUP BY 1, 2`
    ),
    select(
      `WITH x AS (
        SELECT ${trackQueue} AS "queueId",
          COUNT(*)::int AS "total",
          COUNT(${finishedAt})::int AS "resolved",
          AVG(CASE WHEN tt."startedAt" IS NOT NULL THEN ${handleSeconds} END)::float AS "avgHandle",
          AVG(CASE WHEN tt."startedAt" IS NOT NULL THEN GREATEST(${waitSeconds}, 0) END)::float AS "avgWait"
        ${tracks} AND ${range('tt."createdAt"')}
        GROUP BY 1
      )
      SELECT x.*, COALESCE(q.name, 'Sem fila') AS "name", q.color
      FROM x LEFT JOIN "Queues" q ON q.id = x."queueId" AND q."companyId" = :companyId
      ORDER BY x.total DESC`
    ),
    select(
      `WITH x AS (
        SELECT ${trackUser} AS "userId",
          COUNT(*) FILTER (WHERE ${range('tt."createdAt"')})::int AS "total",
          COUNT(*) FILTER (WHERE ${range(finishedAt)})::int AS "resolved",
          AVG(CASE WHEN tt."startedAt" IS NOT NULL AND ${range(finishedAt)}
            THEN ${handleSeconds} END)::float AS "avgHandle",
          AVG(CASE WHEN ${range('tt."startedAt"')}
            THEN GREATEST(${waitSeconds}, 0) END)::float AS "avgWait"
        ${tracks}
        GROUP BY 1
      )
      SELECT u.id, u.name, u.online,
        COALESCE(x.total, 0) AS "total",
        COALESCE(x.resolved, 0) AS "resolved",
        x."avgHandle", x."avgWait",
        (SELECT COUNT(*)::int FROM "Tickets" o WHERE o."companyId" = :companyId
          AND o."userId" = u.id AND o.status = 'open' AND o."isGroup" = false) AS "open",
        (SELECT ROUND(AVG(r.rate), 1)::float FROM "UserRatings" r WHERE r."companyId" = :companyId
          AND r."userId" = u.id AND ${range('r."createdAt"')}) AS "rating"
      FROM "Users" u LEFT JOIN x ON x."userId" = u.id
      WHERE u."companyId" = :companyId AND (CAST(:userId AS int) IS NULL OR u.id = :userId)
      ORDER BY "total" DESC, u.name`
    ),
    select(
      `SELECT w.id, w.name, w.status, COUNT(tt.id)::int AS "total"
      FROM "Whatsapps" w
      LEFT JOIN ("TicketTraking" tt JOIN "Tickets" t ON t.id = tt."ticketId"
          AND t."isGroup" = false ${trackFilter})
        ON tt."whatsappId" = w.id AND ${range('tt."createdAt"')}
      WHERE w."companyId" = :companyId
      GROUP BY w.id, w.name, w.status
      ORDER BY "total" DESC, w.name`
    ),
    select(
      `SELECT c.id, c.name,
        COUNT(*)::int AS "messages",
        COUNT(DISTINCT m.participant) FILTER (WHERE m."fromMe" = false)::int AS "participants",
        MAX(m."createdAt") AS "lastAt"
      FROM "Messages" m
      JOIN "Tickets" t ON t.id = m."ticketId"
      JOIN "Contacts" c ON c.id = t."contactId"
      WHERE m."companyId" = :companyId AND t."isGroup" = true AND ${range('m."createdAt"')}
        AND (CAST(:queueId AS int) IS NULL OR t."queueId" = :queueId)
      GROUP BY c.id, c.name
      ORDER BY "messages" DESC
      LIMIT 8`
    ),
    select(
      `SELECT
        (SELECT COUNT(*)::int FROM "Contacts" WHERE "companyId" = :companyId AND "isGroup" = true) AS "total",
        (SELECT COUNT(DISTINCT t."contactId")::int FROM "Messages" m JOIN "Tickets" t ON t.id = m."ticketId"
          WHERE m."companyId" = :companyId AND t."isGroup" = true AND ${range('m."createdAt"')}
          AND (CAST(:queueId AS int) IS NULL OR t."queueId" = :queueId)) AS "active",
        (SELECT COUNT(*)::int FROM "Messages" m JOIN "Tickets" t ON t.id = m."ticketId"
          WHERE m."companyId" = :companyId AND t."isGroup" = true AND ${range('m."createdAt"')}
          AND (CAST(:queueId AS int) IS NULL OR t."queueId" = :queueId)) AS "messages"`
    ),
    select(
      `SELECT COUNT(*)::int AS "count",
        ROUND(AVG(r.rate), 1)::float AS "average",
        COUNT(*) FILTER (WHERE r.rate > 8)::int AS "promoters",
        COUNT(*) FILTER (WHERE r.rate IN (7, 8))::int AS "passives",
        COUNT(*) FILTER (WHERE r.rate < 7)::int AS "detractors"
      FROM "UserRatings" r
      WHERE r."companyId" = :companyId AND ${range('r."createdAt"')}
        AND (CAST(:userId AS int) IS NULL OR r."userId" = :userId)`
    ),
    select(`SELECT id, name FROM "Queues" WHERE "companyId" = :companyId ORDER BY name`),
    select(`SELECT id, name FROM "Users" WHERE "companyId" = :companyId ORDER BY name`)
  ]);

  return {
    current,
    previous,
    now,
    byDay,
    heatmap,
    byQueue,
    byUser,
    byConnection,
    groups: { ...groupTotals, top: groups },
    rating,
    options: { queues, users }
  };
};

export default DashboardOverviewService;
