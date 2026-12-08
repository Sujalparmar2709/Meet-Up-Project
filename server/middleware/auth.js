import { clerkClient, getAuth } from "@clerk/express"
import { sql } from "../config/db.js"
export const protect = async (req, res, next) => {
    const auth = getAuth(req);
    const userId = auth?.userId || req.auth?.userId;

    if (!userId) {
        return res.status(401).json({ error: "Not authorized, authentication required" });
    }
    req.user = { id: userId };

    const userActivePlan = auth.has({ plan: "premium" }) ? "premium" : "free";
    const users = await sql`SELECT name, plan FROM users WHERE id = ${userId}`
    if (users.length === 0) {
        const clerkUser = await clerkClient.users.getUser(userId);
        const email = clerkUser.emailAddresses.find(
            (address) => address.id === clerkUser.primaryEmailAddressId
        )?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;

        if (!email) {
            return res.status(400).json({ error: "No email address is associated with this account" });
        }

        const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ")
            || clerkUser.username
            || "User";

        await sql`
            INSERT INTO users (id, name, email, image, plan)
            VALUES (${userId}, ${name}, ${email}, ${clerkUser.imageUrl || null}, ${userActivePlan})
            ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                email = EXCLUDED.email,
                image = EXCLUDED.image,
                plan = EXCLUDED.plan,
                updated_at = NOW()
        `;
    } else if (userActivePlan !== users[0].plan) {
        await sql`UPDATE users SET plan = ${userActivePlan} WHERE id = ${userId}`
    }
    next();
}
