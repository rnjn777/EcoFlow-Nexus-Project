-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "total_reports" INTEGER NOT NULL DEFAULT 0,
    "approved_reports" INTEGER NOT NULL DEFAULT 0,
    "trust_score" REAL NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Report" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL,
    "severity" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "location" TEXT NOT NULL,
    "rainIntensity" TEXT NOT NULL,
    "image" TEXT,
    "processed_image" TEXT,
    "is_waterlogged" BOOLEAN,
    "confidence_score" REAL,
    "user_id" INTEGER,
    "is_approved" BOOLEAN NOT NULL DEFAULT false,
    "is_rejected" BOOLEAN NOT NULL DEFAULT false,
    "approved_at" DATETIME,
    "rejected_at" DATETIME,
    "reportCount" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "Report_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Corridor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "description" TEXT,
    "contact" TEXT,
    "area_sqm" REAL,
    "area_sqkm" REAL,
    "connected_anchors" INTEGER,
    "score" REAL,
    "priority_level" TEXT,
    "upvotes" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "recommendations" TEXT,
    "nearby_landmarks" TEXT,
    "geometry" TEXT,
    "timestamp" REAL,
    "reported_by_user" BOOLEAN DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_trust_score_idx" ON "User"("trust_score");

-- CreateIndex
CREATE INDEX "Report_user_id_idx" ON "Report"("user_id");
