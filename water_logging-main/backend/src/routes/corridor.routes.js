import express from "express";
import prisma from "../db.js";
import auth from "../middleware/auth.middleware.js";

const router = express.Router();

/**
 * POST /api/corridors/:id/upvote
 * Upvote/verify a green corridor
 * Requires authentication. Allows only one upvote per user per corridor.
 */
router.post("/:id/upvote", auth, async (req, res) => {
  try {
    const corridorId = req.params.id;
    const userId = req.user.userId;

    // Check if user already upvoted this corridor
    const existingUpvote = await prisma.corridorUpvote.findUnique({
      where: {
        userId_corridorId: {
          userId: userId,
          corridorId: corridorId
        }
      }
    });

    if (existingUpvote) {
      return res.status(400).json({ message: "You have already verified this area." });
    }

    // Insert the upvote and increment the count in a transaction
    const update = await prisma.$transaction([
      prisma.corridorUpvote.create({
        data: {
          userId: userId,
          corridorId: corridorId
        }
      }),
      prisma.corridor.update({
        where: { id: corridorId },
        data: { upvotes: { increment: 1 } }
      })
    ]);

    res.json({
      status: "upvoted",
      message: "Success",
      count: update[1].upvotes
    });
  } catch (error) {
    if (error.code === 'P2025') {
       // Record to update not found (Corridor might not exist)
       // Let's create it if it doesn't exist? Actually UrbanGreen backend should create it, but we can do an upsert
       return res.status(404).json({ message: "Corridor zone not found in DB." });
    }
    console.error("UPVOTE ERROR:", error);
    res.status(500).json({ message: "Server error during upvote." });
  }
});

export default router;
