const db = require('./config/db');
const bcrypt = require('bcryptjs');

async function createAdmin() {
    try {
        const hashedPassword = await bcrypt.hash('admin123', 8);
        const email = 'admin@nexgen.com';
        
        // Check if exists
        const [existing] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
        if (existing.length === 0) {
            await db.execute(
                "INSERT INTO users (fullname, email, password, phone, role) VALUES (?, ?, ?, ?, ?)",
                ['Super Admin', email, hashedPassword, '0000', 'admin']
            );
            console.log("Admin created successfully!");
        } else {
            // Force role to admin just in case
            await db.execute("UPDATE users SET role = 'admin', password = ? WHERE email = ?", [hashedPassword, email]);
            console.log("Admin updated successfully!");
        }
    } catch(e) {
        console.error(e);
    } process.exit(0);
}
createAdmin();
