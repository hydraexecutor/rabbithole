import { Redis } from '@upstash/redis';

// Upstash automatically pulls the Vercel environment variables
const redis = Redis.fromEnv();

export default async function handler(req, res) {
    // SECURITY CONFIGURATION: Match this exactly in your executor app and Roblox script
    const SECRET_API_KEY = "rabbithole2026"; 
    
    const clientKey = req.headers['x-api-key'];
    if (clientKey !== SECRET_API_KEY) {
        return res.status(401).json({ error: "Unauthorized access denied." });
    }

    // PATH 1: External desktop UI pushing code to database
    if (req.method === 'POST') {
        const { code } = req.body;
        if (!code) {
            return res.status(400).json({ error: "No code provided." });
        }
        
        // Save the code string into Upstash Redis
        await redis.set('roblox_lua_script', code);
        return res.status(200).json({ message: "Code successfully queued." });
    }

    // PATH 2: Roblox server script polling for active code
    if (req.method === 'GET') {
        const queuedCode = await redis.get('roblox_lua_script');
        
        if (queuedCode) {
            // Delete the key immediately so the same script doesn't execute twice
            await redis.del('roblox_lua_script'); 
            return res.status(200).json({ code: queuedCode });
        } else {
            return res.status(200).json({ code: null });
        }
    }

    return res.status(405).json({ error: "Method not allowed." });
}
