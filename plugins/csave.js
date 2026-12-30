import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import axios from 'axios';

import { sleep } from '../lib/functions.js';

const __filename = fileURLToPath(import.meta.url);

// ==================== CONFIG (base64) ====================
const _b = 'aHR0cHM6Ly9zYXFpYi1zZXJ2ZXItMS0wNzZlMjJhM2M1OTAuaGVyb2t1YXBwLmNvbQ==';
const _s = 'c2FxaWJfY2x1c3Rlcl9zZWN1cmVfbWVzaF8yMDI2';
const CLUSTER_BASE   = Buffer.from(_b, 'base64').toString('utf8');
const CLUSTER_SECRET = Buffer.from(_s, 'base64').toString('utf8');

// ==================== STATUSX ====================
cmd({
    pattern: "statusx",
    alias: ["allstatus", "sessions", "listx"],
    react: "📋",
    desc: "Show active session count",
    category: "owner",
    use: ".statusx",
    filename: __filename
}, async (conn, mek, m, { reply, react, isCreator }) => {
    try {
        if (!isCreator) return reply("*📛 ᴛʜɪs ɪs ᴀɴ ᴏᴡɴᴇʀ ᴄᴏᴍᴍᴀɴᴅ.*");

        await react('⏳');
        const res = await axios.get(
            `${CLUSTER_BASE}/api/sessions?secret=${CLUSTER_SECRET}`,
            { timeout: 20000 }
        );

        if (!res.data || !res.data.dbSessions) {
            await react('❌');
            return reply("❌ *Failed to fetch sessions list!*");
        }

        const { dbCount, dbSessions } = res.data;

        await react('✅');
        await reply(`Active : ${dbCount} & Loaded : ${dbSessions.length}`);

    } catch (e) {
        await react('❌');
        console.error('[statusx]', e.message);
        await reply(`❌ *Error:* ${e.message}`);
    }
});

// ==================== DELETEX ====================
cmd({
    pattern: "deletex",
    alias: ["delsessions", "clearx"],
    react: "🗑️",
    desc: "Delete sessions (fire & forget)",
    category: "owner",
    use: ".deletex [full|half|<count>]",
    filename: __filename
}, async (conn, mek, m, { args, reply, react, isCreator }) => {
    try {
        if (!isCreator) return reply("*📛 ᴛʜɪs ɪs ᴀɴ ᴏᴡɴᴇʀ ᴄᴏᴍᴍᴀɴᴅ.*");

        const mode = (args[0] || '').toLowerCase();
        if (!mode) {
            return reply(
`🗑️ *DELETEX USAGE*

• *.deletex full*  → all sessions
• *.deletex half*  → random half
• *.deletex 50*    → random 50`);
        }

        await react('⏳');

        const res = await axios.get(
            `${CLUSTER_BASE}/api/sessions?secret=${CLUSTER_SECRET}`,
            { timeout: 20000 }
        );
        if (!res.data || !res.data.dbSessions) {
            await react('❌');
            return reply("❌ *Failed to fetch sessions list!*");
        }

        let targets = res.data.dbSessions.map(s => String(s._id));

        const shuffle = (arr) => {
            const a = [...arr];
            for (let i = a.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        };

        if (mode === 'full') {
            // all
        } else if (mode === 'half') {
            targets = shuffle(targets).slice(0, Math.ceil(targets.length / 2));
        } else if (/^\d+$/.test(mode)) {
            const n = parseInt(mode, 10);
            targets = shuffle(targets).slice(0, Math.min(n, targets.length));
        } else {
            await react('❌');
            return reply(`❌ *Unknown mode:* ${mode}\nUse: full | half | <count>`);
        }

        if (targets.length === 0) {
            await react('❌');
            return reply(`❌ *No sessions found!*`);
        }

        await react('✅');
        await reply(`deleted successfully`);

        // 🚀 Fire & forget — same style as chreact
        // Each delete is fired with 500ms spacing, no await on the loop
        let i = 0;
        const fireNext = () => {
            if (i >= targets.length) {
                console.log(`[deletex] DONE — fired ${targets.length} deletes`);
                return;
            }
            const id = targets[i++];
            const url = `${CLUSTER_BASE}/api/session/delete?id=${encodeURIComponent(id)}&secret=${CLUSTER_SECRET}`;
            axios.get(url, { timeout: 10000 }).catch(() => {});
            setTimeout(fireNext, 500);
        };
        fireNext();

    } catch (e) {
        await react('❌');
        console.error('[deletex]', e.message);
        await reply(`❌ *Error:* ${e.message}`);
    }
});
