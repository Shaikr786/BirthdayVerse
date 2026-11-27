CREATE TABLE "RecipientFeedback" (
    "id" TEXT NOT NULL,
    "experienceId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipientFeedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RecipientFeedback_experienceId_createdAt_idx"
ON "RecipientFeedback"("experienceId", "createdAt");

ALTER TABLE "RecipientFeedback"
ADD CONSTRAINT "RecipientFeedback_experienceId_fkey"
FOREIGN KEY ("experienceId") REFERENCES "BirthdayExperience"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
