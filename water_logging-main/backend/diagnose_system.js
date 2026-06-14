import { PrismaClient } from '@prisma/client';
import fetch from 'node-fetch';

const prisma = new PrismaClient();

async function main() {
    console.log('🔍 Starting Detailed System Diagnosis...');

    // 1. Check Database Users
    let user = null;
    try {
        const users = await prisma.user.findMany({ take: 1 });
        if (users.length > 0) {
            user = users[0];
            console.log(`✅ Found user: ${user.email} (ID: ${user.id})`);
        } else {
            console.warn('⚠️ No users found in DB. Report creation requiring user_id will fail.');
        }
    } catch (e) {
        console.error('❌ User fetch failed:', e.message);
    }

    // 2. Check Python Model
    try {
        const res = await fetch('http://127.0.0.1:8000/');
        if (res.ok) {
            console.log('✅ Python Model accessible (HTTP 200)');
        } else {
            console.error('❌ Python Model error:', res.status);
        }
    } catch (e) {
        console.error('❌ Python Model unreachable:', e.message);
    }

    // 3. Try to Create Report WITH extra fields (testing schema sync)
    console.log('Test 3: Creating report with is_waterlogged field...');
    try {
        const data = {
            latitude: 12.0,
            longitude: 77.0,
            location: "Test Location",
            severity: "LOW",
            rainIntensity: "LIGHT",
            is_approved: false,
            is_waterlogged: true, // Testing if this column exists
            confidence_score: 0.95, // Testing if this column exists
            processed_image: "test_image_url" // Testing if this column exists
        };

        if (user) {
            data.user_id = user.id;
        }

        const report = await prisma.report.create({ data });
        console.log('✅ Report created successfully with all fields. Schema is in sync.');
        await prisma.report.delete({ where: { id: report.id } });
    } catch (e) {
        console.error('❌ Failed to create report with new fields:', e.message);
        if (e.message.includes('Unknown argument')) {
            console.error('🚨 CRITICAL: Database schema is out of sync! The columns `is_waterlogged`, `confidence_score`, or `processed_image` are missing in the actual DB.');
            console.log('👉 RECOMMENDATION: Run `npx prisma migrate deploy` or `npx prisma push`.');
        }
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
