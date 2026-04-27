// index.js - Profesyonel WhatsApp Botu (V9 - ULTRA PERFORMANS & ANTI-FREEZE)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import fs from 'fs';

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    Browsers,
    makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');

import pino from 'pino';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import qrcode from 'qrcode-terminal';
const sqlite3 = require('sqlite3').verbose();

// --- AYARLAR ---
const PORT = 3000;
const KEYWORDS_FILE = 'keywords.txt';

// --- KELİMELERİ OKUMA ---
function getKeywords() {
    try {
        if (!fs.existsSync(KEYWORDS_FILE)) {
            const defaults = "fiyat\nsatılık\nkiralık\nacil\nalıyorum";
            fs.writeFileSync(KEYWORDS_FILE, defaults);
            return defaults.split('\n');
        }
        const fileContent = fs.readFileSync(KEYWORDS_FILE, 'utf-8');
        return fileContent.split('\n')
            .map(k => k.trim().toLocaleLowerCase('tr-TR'))
            .filter(k => k.length > 0);
    } catch (error) { return []; }
}

let KEYWORDS = getKeywords();

fs.watchFile(KEYWORDS_FILE, () => {
    console.log("🔄 Kelime listesi güncellendi!");
    KEYWORDS = getKeywords();
});

// --- HAFIZA SİSTEMLERİ ---
let SPAM_CACHE = new Set();
const LID_CACHE = new Map();

// --- VERİTABANI (WAL MODU - Donmayı Önler) ---
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Veritabanı hatası:', err.message);
    else {
        console.log('📦 Veritabanı Hazır - Turbo Mod (WAL) Aktif');
        db.run('PRAGMA journal_mode = WAL;'); // Çok hızlı yazma modu
        db.run('PRAGMA synchronous = NORMAL;');
        db.run('PRAGMA cache_size = 10000;'); // RAM'de daha fazla önbellek tut
    }
});

db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_name TEXT,
    sender_number TEXT,
    message_body TEXT,
    group_jid TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

db.run(`CREATE INDEX IF NOT EXISTS idx_timestamp ON messages(timestamp DESC)`);

// --- RAM KORUMA SİSTEMİ ---
// Node.js çöp toplayıcısını (Garbage Collector) rahatlatmak için
setInterval(() => {
    if (SPAM_CACHE.size > 5000) SPAM_CACHE.clear();
    if (LID_CACHE.size > 2000) LID_CACHE.clear();

    // RAM kullanımı çok artarsa konsola bilgi ver
    const used = process.memoryUsage().heapUsed / 1024 / 1024;
    if (used > 500) { // 500MB'ı geçerse
        console.log(`⚠️ Yüksek RAM Kullanımı: ${Math.round(used)} MB - Önbellekler temizlendi.`);
        if (global.gc) { global.gc(); } // Eğer GC açıksa zorla temizle
    }
}, 30 * 60 * 1000); // 30 dakikada bir

// --- WEB SERVER ---
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

app.use(express.static('public'));
app.use(express.json());

app.get('/api/messages', (req, res) => {
    db.all("SELECT * FROM messages ORDER BY id DESC LIMIT 100", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.delete('/api/messages/:id', (req, res) => {
    const id = req.params.id;
    db.run("DELETE FROM messages WHERE id = ?", id, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        io.emit('message_deleted', [id]);
        res.json({ message: "Silindi" });
    });
});

app.post('/api/messages/bulk-delete', (req, res) => {
    const { ids } = req.body;
    if (!ids || ids.length === 0) return res.status(400).json({ error: "ID yok" });
    const placeholders = ids.map(() => '?').join(',');
    const sql = `DELETE FROM messages WHERE id IN (${placeholders})`;
    db.run(sql, ids, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        io.emit('message_deleted', ids);
        res.json({ message: `${this.changes} mesaj silindi` });
    });
});

app.delete('/api/messages/all/clear', (req, res) => {
    db.run("DELETE FROM messages", function (err) {
        if (err) return res.status(500).json({ error: err.message });
        io.emit('all_messages_cleared');
        res.json({ message: "Tüm veritabanı temizlendi" });
    });
});

process.on('uncaughtException', (err) => { console.log('⚠️ HATA:', err.message); });

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" }))
        },
        syncFullHistory: false, // GEÇMİŞİ YÜKLEME (Donmayı önleyen en önemli ayar)
        markOnlineOnConnect: false, // Çevrimiçi görünme (Hız kazandırır)
        generateHighQualityLinkPreview: false, // Link önizlemesi yapma
        printQRInTerminal: false,
        browser: Browsers.ubuntu('Chrome'),
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
        retryRequestDelayMs: 2000,
        // Yüksek mesaj trafiği için işlem limiti artırıldı
        getMessage: async (key) => { return { conversation: 'hello' } }
    });

    async function findRealNumber(targetLid, groupJid) {
        if (LID_CACHE.has(targetLid)) return LID_CACHE.get(targetLid);
        try {
            const metadata = await sock.groupMetadata(groupJid);
            const participant = metadata.participants.find(p => p.id === targetLid);
            if (participant && participant.phoneNumber) {
                const realNumber = participant.phoneNumber.split('@')[0];
                LID_CACHE.set(targetLid, realNumber);
                return realNumber;
            }
        } catch (e) { }
        return targetLid.split('@')[0];
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        // QR Kodun Ekrana Basıldığı Düzeltilmiş Kısım
        if (qr) {
            qrcode.generate(qr, { small: true }, function (qrcodeText) {
                console.log('\n📱 WhatsApp Bağlı Cihazlar Menüsünden Bu Kodu Okutun:\n');
                console.log(qrcodeText);
            });
        }

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) connectToWhatsApp();
        } else if (connection === 'open') {
            console.log('✅ Sistem Aktif (ULTRA Performans Modu)');
        }
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        // Sadece yeni gelen mesajları işle, geçmiş senkronizasyonunu atla
        if (type !== 'notify') return;

        try {
            for (const msg of messages) {
                if (!msg.message || msg.key.fromMe) continue;

                // --- PERFORMANS FİLTRELERİ (Donmayı Önler) ---

                // 1. Durum Güncellemelerini (Hikayeleri) Yoksay (@broadcast)
                if (msg.key.remoteJid === 'status@broadcast') continue;

                // 2. Geçmiş Senkronizasyon Paketlerini Yoksay (En çok bu dondurur)
                if (msg.message.protocolMessage || msg.message.senderKeyDistributionMessage) continue;

                const jid = msg.key.remoteJid;
                const isGroup = jid.endsWith('@g.us');
                const isChannel = jid.endsWith('@newsletter');

                if (!isGroup && !isChannel) continue;
                if (isGroup && !msg.key.participant) continue;

                // Mesaj içeriğini al
                const msgType = Object.keys(msg.message)[0];

                // Sadece Metin İçerenleri Al (Performans İçin Resim/Video İndirme)
                let body = "";
                if (msgType === 'conversation') body = msg.message.conversation;
                else if (msgType === 'extendedTextMessage') body = msg.message.extendedTextMessage.text;
                else if (msgType === 'imageMessage') body = msg.message.imageMessage.caption;
                else if (msgType === 'videoMessage') body = msg.message.videoMessage.caption;

                if (!body) continue;

                // Kelime Filtresi
                const lowerBody = body.toLocaleLowerCase('tr-TR').trim();
                if (!KEYWORDS.some(word => lowerBody.includes(word))) continue;

                // Spam Kontrolü
                const rawSender = msg.key.participant || msg.key.remoteJid;
                let senderNumber = rawSender.split('@')[0];

                if (isGroup && (rawSender.includes('@lid') || senderNumber.length > 15)) {
                    senderNumber = await findRealNumber(rawSender, jid);
                }

                let senderName = msg.pushName || senderNumber;
                const spamKey = `${senderNumber}-${lowerBody}`;

                if (SPAM_CACHE.has(spamKey)) continue;
                SPAM_CACHE.add(spamKey);
                setTimeout(() => SPAM_CACHE.delete(spamKey), 30 * 60 * 1000);

                // Veritabanına Yaz
                const stmt = db.prepare(`INSERT INTO messages (sender_name, sender_number, message_body, group_jid) VALUES (?, ?, ?, ?)`);
                stmt.run(senderName, senderNumber, body, jid, function (err) {
                    if (!err) {
                        const leadData = {
                            id: this.lastID,
                            time: new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
                            group: isChannel ? "Kanal Mesajı" : "Grup Mesajı",
                            sender: senderName,
                            number: senderNumber,
                            message: body,
                            link: (isChannel || senderNumber.length > 15) ? "#" : `https://wa.me/${senderNumber}`
                        };
                        io.emit('new_message', leadData);
                    }
                });
                stmt.finalize();
            }
        } catch (error) { }
    });
}

connectToWhatsApp();

httpServer.listen(PORT, () => {
    console.log(`🚀 Panel: http://localhost:${PORT}`);
});