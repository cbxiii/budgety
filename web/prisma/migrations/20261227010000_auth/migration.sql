CREATE TABLE "AppSession" (
  id text PRIMARY KEY,
  subject text NOT NULL,
  sid text NOT NULL,
  payload jsonb NOT NULL,
  idle timestamptz NOT NULL,
  expires timestamptz NOT NULL
);
CREATE INDEX "AppSession_subject" ON "AppSession"(subject);
CREATE INDEX "AppSession_expiry" ON "AppSession"(idle);
CREATE TABLE "RequestWindow" (
  bucket text PRIMARY KEY,
  hits integer NOT NULL,
  expires timestamptz NOT NULL
);
