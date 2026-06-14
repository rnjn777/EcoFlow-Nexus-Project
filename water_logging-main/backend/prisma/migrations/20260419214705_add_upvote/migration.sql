-- CreateTable
CREATE TABLE "CorridorUpvote" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "corridorId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CorridorUpvote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CorridorUpvote_corridorId_fkey" FOREIGN KEY ("corridorId") REFERENCES "Corridor" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CorridorUpvote_corridorId_idx" ON "CorridorUpvote"("corridorId");

-- CreateIndex
CREATE UNIQUE INDEX "CorridorUpvote_userId_corridorId_key" ON "CorridorUpvote"("userId", "corridorId");
