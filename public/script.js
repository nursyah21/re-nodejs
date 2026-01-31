const b=document.getElementById('in'),box=document.getElementById('box'),app=document.getElementById('app');
const header = document.querySelector('.header');
const myUser = localStorage.getItem('myUser') || 'User-' + Math.floor(Math.random()*9000+1000);
localStorage.setItem('myUser', myUser);

let db;
const request = indexedDB.open("ChatDB", 3);
request.onsuccess = (e) => { db = e.target.result; loadLocalHistory(); };
request.onupgradeneeded = (e) => {
    db = e.target.result;
    if(db.objectStoreNames.contains("messages")) db.deleteObjectStore("messages");
    db.createObjectStore("messages", { keyPath: "id" });
};

function setStatus(text, color = "white") {
    header.innerText = text;
    header.style.color = color;
}

function saveLocal(data) {
    if(!db) return;
    const tx = db.transaction("messages", "readwrite");
    tx.objectStore("messages").put(data);
}

function loadLocalHistory() {
    setStatus("Memuat Chat...");
    const tx = db.transaction("messages", "readonly");
    const msgs = [];
    tx.objectStore("messages").openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) { msgs.push(cursor.value); cursor.continue(); }
        else {
            msgs.sort((a,b)=>a.id-b.id).forEach(d=>addUI(d.user, d.msg, d.time, d.id, false));
            setStatus("Chatroom"); // Kembali normal setelah fetch lokal selesai
        }
    };
}

let socket;
function connect() {
    setStatus("Menghubungkan...");
    const prot = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    socket = new WebSocket(prot + '//' + window.location.host);

    socket.onopen = () => setStatus("Online", "#00ff00");
    
    socket.onmessage = (e) => {
        const d = JSON.parse(e.data);
        if (!document.getElementById('m' + d.id)) addUI(d.user, d.msg, d.time, d.id, true);
    };

    socket.onclose = () => {
        setStatus("Offline (Mencoba lagi...)", "#ff4444");
        setTimeout(connect, 2000);
    };
}

function addUI(u, m, t, id, shouldSave) {
    if (document.getElementById('m' + id)) return;
    const isMe = u === myUser;
    const d=document.createElement('div');
    d.id = 'm' + id;
    d.className = 'msg ' + (isMe ? 'me' : 'other');
    d.innerHTML = (isMe ? '' : '<span class="u">'+u+'</span>') + `<div class="content">${m}</div><div class="t">${t}</div>`;
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
    if(shouldSave) saveLocal({id, user:u, msg:m, time:t});
}

function send(){
    const msg = b.value.trim();
    if(!msg || socket.readyState !== 1) return;
    const now = new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
    const msgId = Date.now() + Math.floor(Math.random()*1000);
    addUI(myUser, msg, now, msgId, true);
    socket.send(JSON.stringify({id: msgId, user: myUser, msg: msg}));
    b.value=''; b.style.height=''; b.focus();
}

b.addEventListener('keydown', (e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });

function fixLayout() {
    if (window.visualViewport) {
        app.style.height = window.visualViewport.height + "px";
        app.style.top = window.visualViewport.offsetTop + "px";
    }
    box.scrollTop = box.scrollHeight;
}
window.visualViewport?.addEventListener('resize', fixLayout);
connect();
fixLayout();
