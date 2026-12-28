DELETE FROM "AppSession";
ALTER TABLE "UserIdentity" ADD COLUMN "ownerSlot" TEXT;
CREATE UNIQUE INDEX "UserIdentity_ownerSlot_key" ON "UserIdentity"("ownerSlot");
ALTER TABLE "Workspace" ADD COLUMN "setupDismissedAt" TIMESTAMP(3);
