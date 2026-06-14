import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "WL_9f8a7b6c5d4e3f2a1_secure_random_secret";

async function testReportFlow() {
    console.log("🔵 Starting Report Flow Test...");

    try {
        // 1. Create a fresh user
        const email = `testuser_${Date.now()}@example.com`;
        console.log(`Creating user: ${email}`);
        const user = await prisma.user.create({
            data: {
                name: "Test User",
                email,
                password: "hashedpassword", // dummy
                role: "USER"
            }
        });
        console.log(`✅ User created. ID: ${user.id}`);

        // 2. Create Report for this user
        console.log("Attempting to create report...");
        const reportData = {
            latitude: 12.9716,
            longitude: 77.5946,
            location: "Test Location",
            severity: "MODERATE",
            rainIntensity: "HEAVY",
            image: "https://via.placeholder.com/150", // dummy image
            user_id: user.id
        };

        const report = await prisma.report.create({
            data: reportData
        });

        console.log(`✅ Report created successfully. ID: ${report.id}`);

    } catch (error) {
        console.error("❌ Test Failed:", error);
    } finally {
        await prisma.$disconnect();
    }
}

testReportFlow();
