-- CreateTable
CREATE TABLE "MonthlyBudget" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "month" DATE NOT NULL,

    CONSTRAINT "MonthlyBudget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BudgetLimit" (
    "workspaceId" TEXT NOT NULL,
    "budgetId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "limitCents" BIGINT NOT NULL,

    CONSTRAINT "BudgetLimit_pkey" PRIMARY KEY ("budgetId","categoryId")
);

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyBudget_workspaceId_month_key" ON "MonthlyBudget"("workspaceId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyBudget_workspaceId_id_key" ON "MonthlyBudget"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "BudgetLimit_workspaceId_categoryId_idx" ON "BudgetLimit"("workspaceId", "categoryId");

-- AddForeignKey
ALTER TABLE "MonthlyBudget" ADD CONSTRAINT "MonthlyBudget_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetLimit" ADD CONSTRAINT "BudgetLimit_workspaceId_budgetId_fkey" FOREIGN KEY ("workspaceId", "budgetId") REFERENCES "MonthlyBudget"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetLimit" ADD CONSTRAINT "BudgetLimit_workspaceId_categoryId_fkey" FOREIGN KEY ("workspaceId", "categoryId") REFERENCES "Category"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MonthlyBudget" ADD CONSTRAINT "month_start" CHECK (EXTRACT(DAY FROM "month") = 1);
ALTER TABLE "BudgetLimit" ADD CONSTRAINT "nonnegative_limit" CHECK ("limitCents" >= 0);
