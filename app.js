import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { WebSocketServer } from 'ws';
const db = new DatabaseSync('data.db');
db.exec("CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY, user TEXT, msg TEXT, time TEXT)");
const server = createServer((req, res) => {
if (req.url === '/') {
res.writeHead(200, {'Content-Type': 'text/html'});
res.end(readFileSync('index.html'));
} else if (req.url === '/history') {
const data = db.prepare("SELECT user, msg, time FROM chat").all();
res.end(JSON.stringify(data));
}
});
const wss = new WebSocketServer({ server });
wss.on('connection', (ws) => {
ws.on('message', (raw) => {
try {
const data = JSON.parse(raw);
if (!data.msg.trim()) return;
const now = new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
const payload = JSON.stringify({user: data.user, msg: data.msg, time: now});
db.prepare("INSERT INTO chat (user, msg, time) VALUES (?, ?, ?)").run(data.user, data.msg, now);
wss.clients.forEach(client => {
if (client.readyState === 1) client.send(payload);
});
} catch(e) {}
});
});
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => console.log('Server run on localhost:' + PORT));
