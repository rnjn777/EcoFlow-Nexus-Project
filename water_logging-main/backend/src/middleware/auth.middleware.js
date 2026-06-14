import jwt from "jsonwebtoken";
import prisma from "../db.js";

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verify user exists in DB to prevent foreign key errors
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, role: true }
    });

    if (!user) {
      console.warn(`⚠️ Token valid but user ${decoded.userId} not found in DB. Stale session.`);
      return res.status(401).json({ message: "Invalid session - User not found" });
    }

    req.user = {
      userId: user.id,
      role: user.role
    };

    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);
    return res.status(401).json({ message: "Invalid token" });
  }
};

export const isAdmin = (req, res, next) => {
  console.log(`🔐 AUTH CHECK - User ID: ${req.user.userId}, Role: ${req.user.role}`);

  if (req.user.role !== "ADMIN") {
    console.log(`❌ ADMIN ACCESS DENIED - Role is ${req.user.role}, not ADMIN`);
    return res.status(403).json({ message: "Admin only" });
  }

  console.log(`✅ ADMIN VERIFIED - User ${req.user.userId} has ADMIN role`);
  next();
};

export default auth;
