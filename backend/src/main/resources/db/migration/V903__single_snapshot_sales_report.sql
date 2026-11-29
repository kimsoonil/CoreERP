-- V902's status predicate increased update WAL and prevents HOT for status changes.
-- Keep V902 immutable; remove only that index. Reporting now shares one source CTE.
DROP INDEX coreerp.shipments_confirmed_created;
