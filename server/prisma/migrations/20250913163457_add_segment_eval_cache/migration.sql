-- CreateTable
CREATE TABLE "SegmentEvalCache" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceHash" TEXT NOT NULL,
    "targetHash" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "rubricHash" TEXT NOT NULL,
    "response" TEXT NOT NULL,
    "score" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "SegmentEvalCache_sourceHash_idx" ON "SegmentEvalCache"("sourceHash");

-- CreateIndex
CREATE INDEX "SegmentEvalCache_targetHash_idx" ON "SegmentEvalCache"("targetHash");

-- CreateIndex
CREATE INDEX "SegmentEvalCache_model_idx" ON "SegmentEvalCache"("model");

-- CreateIndex
CREATE UNIQUE INDEX "SegmentEvalCache_sourceHash_targetHash_model_rubricHash_key" ON "SegmentEvalCache"("sourceHash", "targetHash", "model", "rubricHash");
