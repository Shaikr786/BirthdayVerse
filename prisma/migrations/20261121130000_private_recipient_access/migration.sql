ALTER TABLE "BirthdayExperience" ADD COLUMN "accessVersion" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "BirthdayExperience" ADD COLUMN "accessEnabled" BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE "RecipientAccessAttempt" (
    "id" TEXT NOT NULL,
    "experienceId" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "windowStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "blockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RecipientAccessAttempt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RecipientAccessAttempt_experienceId_ipHash_key" ON "RecipientAccessAttempt"("experienceId", "ipHash");
CREATE INDEX "RecipientAccessAttempt_blockedUntil_idx" ON "RecipientAccessAttempt"("blockedUntil");
ALTER TABLE "RecipientAccessAttempt" ADD CONSTRAINT "RecipientAccessAttempt_experienceId_fkey" FOREIGN KEY ("experienceId") REFERENCES "BirthdayExperience"("id") ON DELETE CASCADE ON UPDATE CASCADE;
