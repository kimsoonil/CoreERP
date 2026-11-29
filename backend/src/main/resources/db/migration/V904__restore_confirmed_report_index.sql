-- The no-index candidate restored HOT but increased report scan cost.
-- Keep the measured read index and reduce common work elsewhere.
CREATE INDEX shipments_confirmed_created
ON coreerp.shipments(created_at,id) INCLUDE(sales_order_id)
WHERE status='CONFIRMED';
