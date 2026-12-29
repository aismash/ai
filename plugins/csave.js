import { fileURLToPath } from 'url';
import path from 'path';
import { cmd } from '../command.js';
import { lidToPhone } from '../lib/functions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getTargetJid(m, text) {
    let users = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted ? m.quoted.sender : null;
    if (users) return users;
    const numberPart = String(text || '').split('|')[0].replace(/[^0-9]/g, '');
    if (numberPart.length >= 7) return numberPart + '@s.whatsapp.net';
    return null;
}

async function resolveJid(conn, jid) {
    if (!jid) return null;
    if (jid.includes('@lid')) {
        const phone = await lidToPhone(conn, jid);
        if (phone) return phone.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
    }
    return jid;
}

cmd({
    pattern: "savec",
    alias: ["savecontact", "addc"],
    desc: "Save a contact to the bot account address book",
    react: "💾",
    category: "owner",
    use: ".savec 923001234567 | Name",
    filename: __filename
},
async (conn, mek, m, { from, text, reply, isCreator }) => {
    try {
        if (!isCreator) return reply("🔐 Only the bot owner can use this command.");
        const jid = await resolveJid(conn, getTargetJid(m, text));
        if (!jid) return reply("❌ Give a number with country code.\n\nExample: *.savec 923001234567 | Ali*");
        const rawText = String(text || '').trim();
        const name = (rawText.includes('|')
            ? rawText.split('|')[1]?.trim()
            : (rawText.replace(/[^0-9]/g, '').length >= 7 ? '' : rawText))
            || m.quoted?.pushName
            || conn.contacts?.[jid]?.notify
            || conn.contacts?.[jid]?.name
            || jid.split('@')[0];
        const [check] = await conn.onWhatsApp(jid).catch(() => []);
        if (!check) return reply("❌ This number is not on WhatsApp.");
        await conn.addOrEditContact(check.jid, {
            fullName: name,
            firstName: name.split(' ')[0],
            saveOnPrimaryAddressbook: true
        });
        return reply(`✅ Contact saved!\n\n👤 *Name:* ${name}\n📱 *Number:* ${check.jid.split('@')[0]}`);
    } catch (e) {
        return reply("❌ Failed to save contact: " + (e.message || e));
    }
});

cmd({
    pattern: "delc",
    alias: ["deletecontact", "removec"],
    desc: "Delete a contact from the bot account address book",
    react: "🗑️",
    category: "owner",
    use: ".delc 923001234567",
    filename: __filename
},
async (conn, mek, m, { from, text, reply, isCreator }) => {
    try {
        if (!isCreator) return reply("🔐 Only the bot owner can use this command.");
        const jid = await resolveJid(conn, getTargetJid(m, text));
        if (!jid) return reply("❌ Give a number with country code.\n\nExample: *.delc 923001234567*");
        await conn.removeContact(jid);
        return reply(`✅ Contact deleted!\n\n📱 *Number:* ${jid.split('@')[0]}`);
    } catch (e) {
        return reply("❌ Failed to delete contact: " + (e.message || e));
    }
});
