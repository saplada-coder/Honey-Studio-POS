ALTER TABLE "CashEntry" ADD COLUMN "sourceTransactionId" TEXT;

CREATE UNIQUE INDEX "CashEntry_sourceTransactionId_key" ON "CashEntry"("sourceTransactionId");

WITH candidates AS (
  SELECT
    c."id" AS "cashEntryId",
    t."id" AS "transactionId",
    ROW_NUMBER() OVER (PARTITION BY t."id" ORDER BY c."createdAt", c."id") AS "transactionRank",
    ROW_NUMBER() OVER (PARTITION BY c."id" ORDER BY t."createdAt", t."id") AS "cashEntryRank"
  FROM "CashEntry" c
  JOIN "Transaction" t
    ON (c."date" = t."date" OR c."createdAt"::date = t."createdAt"::date)
    AND c."desc" = t."desc"
    AND c."type" = t."type"
    AND ROUND(c."amt"::numeric, 2) = ROUND(t."amt"::numeric, 2)
  WHERE t."cashAtShop" = true
    AND t."type" IN ('in', 'out')
    AND ROUND(t."amt"::numeric, 2) > 0
),
matches AS (
  SELECT "cashEntryId", "transactionId"
  FROM candidates
  WHERE "transactionRank" = 1 AND "cashEntryRank" = 1
)
UPDATE "CashEntry" c
SET "sourceTransactionId" = matches."transactionId"
FROM matches
WHERE c."id" = matches."cashEntryId";

INSERT INTO "CashEntry" ("id", "date", "desc", "type", "amt", "sourceTransactionId", "createdAt")
SELECT
  'cash-transaction-' || t."id",
  t."date",
  t."desc",
  t."type",
  ROUND(t."amt"::numeric, 2)::double precision,
  t."id",
  t."createdAt"
FROM "Transaction" t
WHERE t."cashAtShop" = true
  AND t."type" IN ('in', 'out')
  AND ROUND(t."amt"::numeric, 2) > 0
  AND NOT EXISTS (
    SELECT 1
    FROM "CashEntry" c
    WHERE c."sourceTransactionId" = t."id"
  )
ON CONFLICT ("sourceTransactionId") DO NOTHING;
