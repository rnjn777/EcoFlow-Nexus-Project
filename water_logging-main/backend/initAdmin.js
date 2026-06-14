import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

async function init() {
    console.log("DB:", process.env.DATABASE_URL);
    try {
        const email = "admin@test.com";

        // Check if exists
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            console.log("User exists, deleting for clean test...");
            await prisma.user.delete({ where: { email } });
        }

        const hash = await bcrypt.hash("admin123", 10);

        console.log("Attempting create...");
        const user = await prisma.user.create({
            data: {
                name: "Admin",
                email: email,
                password: hash,
                role: "ADMIN"
            }
        });
        console.log("Success!", user);
    } catch (e) {
        console.error("FAILED:");
        console.error(e.message);
        // also print validation errors specifically if available
        if (e.meta) console.error("Meta:", e.meta);
    }
}

init();
