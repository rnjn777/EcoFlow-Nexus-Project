import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

console.log("DB URL:", process.env.DATABASE_URL);

const prisma = new PrismaClient();

async function seedAdmin() {
    const email = "admin@test.com";
    const password = "admin123";
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log(`🔵 Seeding Admin User: ${email}`);

    try {
        // Check if user exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            console.log("🟠 Admin user already exists. Updating password and role...");
            await prisma.user.update({
                where: { email },
                data: {
                    password: hashedPassword,
                    role: "ADMIN",
                },
            });
        } else {
            console.log("🟢 Creating new Admin user...");
            await prisma.user.create({
                data: {
                    name: "Admin",
                    email,
                    password: hashedPassword,
                    role: "ADMIN",
                },
            });
        }

        console.log("✅ Admin user setup complete!");
        console.log(`👉 Email: ${email}`);
        console.log(`👉 Password: ${password}`);

    } catch (error) {
        console.error("❌ Error seeding admin:", error);
    } finally {
        await prisma.$disconnect();
    }
}

seedAdmin();
