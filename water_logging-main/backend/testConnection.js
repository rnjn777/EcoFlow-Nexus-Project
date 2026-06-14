import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testConnection() {
    console.log("🔵 Testing Prisma Connection...");
    console.log(`URL: ${process.env.DATABASE_URL ? "Set (Hidden)" : "Not Set"}`);

    try {
        await prisma.$connect();
        console.log("✅ Successfully connected to database!");

        const count = await prisma.user.count();
        console.log(`✅ Can read from database (User count: ${count})`);

        await prisma.$disconnect();
    } catch (err) {
        console.error("❌ Connection Failed:", err.message);
        console.error("Full Error:", JSON.stringify(err, null, 2));
        process.exit(1);
    }
}

testConnection();
