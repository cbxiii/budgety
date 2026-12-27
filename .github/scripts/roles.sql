-- Run as budgety_migrator after each migration in the selected project.
-- The owner provisions all three login roles independently in each project.
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC, budgety_runtime, budgety_reader;
GRANT USAGE ON SCHEMA public TO budgety_runtime, budgety_reader;
GRANT SELECT ON TABLE public._prisma_migrations TO budgety_reader;
REVOKE ALL ON TABLE public._prisma_migrations FROM budgety_runtime;
DO $$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['UserIdentity','Workspace','Account','CategoryGroup','Category','LedgerTransaction','LedgerEntry','Reconciliation','MonthlyBudget','BudgetLimit','AppSession','RequestWindow']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO budgety_runtime', relation);
  END LOOP;
END $$;
COMMIT;
