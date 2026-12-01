-- Business Sales: bring in Square sales every hour (the current and previous month are redone each time,
-- so late refunds and edits show). Before this, Square only updated when someone pressed "Update Square sales".
-- Uses trigger_integration_sync from 0029 (the secret stays in Vault).
select cron.schedule('sync-square-sales', '15 * * * *', $$select public.trigger_integration_sync('square')$$);
