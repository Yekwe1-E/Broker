const db = require('./config/db');
require('dotenv').config();

async function seed() {
    console.log('Seeding test data...');
    try {
        // Get the test user
        const [users] = await db.execute("SELECT id FROM users WHERE email = 'test@example.com'");
        if (!users.length) { console.log('No test user found. Register test@example.com first.'); process.exit(1); }
        const userId = users[0].id;
        console.log(`Found test user id=${userId}`);

        // Insert some pending deposits
        await db.execute("INSERT INTO transactions (user_id, type, amount, status) VALUES (?, 'deposit', 500.00, 'pending')", [userId]);
        await db.execute("INSERT INTO transactions (user_id, type, amount, status) VALUES (?, 'deposit', 1200.00, 'pending')", [userId]);

        // Approve one deposit first so user has balance for withdrawal
        await db.execute("UPDATE users SET balance = 800.00 WHERE id = ?", [userId]);
        await db.execute("INSERT INTO transactions (user_id, type, amount, status) VALUES (?, 'deposit', 800.00, 'approved')", [userId]);

        // Insert a pending withdrawal
        await db.execute("UPDATE users SET balance = balance - 200 WHERE id = ?", [userId]);
        await db.execute("INSERT INTO transactions (user_id, type, amount, status) VALUES (?, 'withdrawal', 200.00, 'pending')", [userId]);

        // Insert a pending KYC
        const [existingKyc] = await db.execute("SELECT id FROM kyc WHERE user_id = ?", [userId]);
        if (!existingKyc.length) {
            await db.execute(
                "INSERT INTO kyc (user_id, document_type, document_file, status) VALUES (?, 'National ID', 'mock_doc_12345.jpg', 'pending')",
                [userId]
            );
            await db.execute("UPDATE users SET kyc_status = 'pending' WHERE id = ?", [userId]);
        }

        console.log('Test data seeded successfully!');
        console.log('  - 2 pending deposits ($500, $1200)');
        console.log('  - 1 pending withdrawal ($200)');
        console.log('  - 1 pending KYC submission');
    } catch(e) {
        console.error('Seed error:', e.message);
    }
    process.exit(0);
}

seed();
