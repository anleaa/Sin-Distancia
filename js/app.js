import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyARILDGyjhh6P7ZOwxyAwU37pwWpx1JnNQ",
  authDomain: "sin-distancia-d15c6.firebaseapp.com",
  databaseURL: "https://sin-distancia-d15c6-default-rtdb.firebaseio.com",
  projectId: "sin-distancia-d15c6",
  storageBucket: "sin-distancia-d15c6.firebasestorage.app",
  messagingSenderId: "1065793702175",
  appId: "1:1065793702175:web:19f1b6424c3e1da85d482a"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. LOGIN & ROLES LOGIC ---
    const loginOverlay = document.getElementById('login-overlay');
    const mainContent = document.getElementById('main-content');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const userInp = document.getElementById('username');
    const passInp = document.getElementById('password');
    const errorMsg = document.getElementById('login-error');

    let currentRole = localStorage.getItem('bff_role'); // 'admin' or 'guest'

    function applyRoleSettings() {
        if (currentRole === 'admin') {
            document.body.classList.add('admin-mode');
        } else {
            document.body.classList.remove('admin-mode');
        }
    }

    if(currentRole) {
        loginOverlay.style.display = 'none';
        mainContent.classList.remove('hidden');
        applyRoleSettings();
    }

    function login() {
        const user = userInp.value.trim().toLowerCase();
        const pass = passInp.value;

        if (user === 'andrea' && pass === 'admin1') {
            currentRole = 'admin';
        } else if (user === 'aleja' && pass === 'forever1') {
            currentRole = 'guest';
        } else {
            errorMsg.textContent = "Credenciales incorrectas.";
            return;
        }

        localStorage.setItem('bff_role', currentRole);
        applyRoleSettings();
        
        if(typeof renderMessages === 'function') renderMessages();

        loginOverlay.classList.add('fade-out');
        setTimeout(() => {
            loginOverlay.style.display = 'none';
            mainContent.classList.remove('hidden');
        }, 800);
    }

    if(loginBtn) loginBtn.addEventListener('click', login);
    if(passInp) passInp.addEventListener('keypress', (e) => { if(e.key === 'Enter') login() });

    if(logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('bff_role');
            currentRole = null;
            userInp.value = '';
            passInp.value = '';
            errorMsg.textContent = '';
            mainContent.classList.add('hidden');
            loginOverlay.classList.remove('fade-out');
            loginOverlay.style.display = 'flex';
        });
    }

    // --- 2. ADMIN MODE (Photo Uploads via REALTIME DATABASE) ---
    const totalPins = 6;
    for(let i = 1; i <= totalPins; i++) {
        const fileInput = document.getElementById(`file-${i}`);
        const imgEl = document.getElementById(`pin-img-${i}`);
        if(!imgEl) continue;

        // Listen for Realtime Updates
        const pinRef = ref(db, `appData/pin_${i}`);
        onValue(pinRef, (snapshot) => {
            if (snapshot.exists()) {
                imgEl.src = snapshot.val().image;
                imgEl.classList.add('loaded');
            }
        });

        if(fileInput) {
            fileInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (!file) return;

                imgEl.style.opacity = '0.5';

                const reader = new FileReader();
                reader.onload = function(event) {
                    const base64Data = event.target.result;
                    compressImage(base64Data, 600, async function(compressedBase64) {
                        try {
                            await set(pinRef, { image: compressedBase64 });
                            imgEl.style.opacity = '1';
                        } catch (err) {
                            console.error(err);
                            alert("Hubo un error al guardar la foto en la nube.");
                            imgEl.style.opacity = '1';
                        }
                    });
                };
                reader.readAsDataURL(file);
            });
        }
    }

    function compressImage(base64Str, maxWidth, callback) {
        const img = new Image();
        img.src = base64Str;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }
            canvas.width = width; canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            callback(canvas.toDataURL('image/jpeg', 0.6)); 
        };
    }

    // --- 3. RANDOM QUOTE LOGIC ---
    const quotes = [
        "Eres el lugar seguro al que siempre quiero regresar.",
        "Aunque la vida cambie, nuestra amistad es mi constante favorita.",
        "Brillas tan fuerte que iluminas incluso mis días más oscuros.",
        "La distancia es solo una prueba para ver hasta dónde viaja el amor.",
        "Gracias por ser mi paz en los días de caos.",
        "No importa la hora ni el lugar, siempre seremos el mejor equipo."
    ];
    
    const quoteEl = document.getElementById('random-quote-text');
    if(quoteEl) {
        const randomIndex = Math.floor(Math.random() * quotes.length);
        quoteEl.textContent = `"${quotes[randomIndex]}"`;
    }

    // --- 4. CHAT LOGIC (REALTIME DATABASE) ---
    const chatContainer = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const chatRef = ref(db, "appData/chat");
    let messages = [];
    let previousMessageCount = 0;
    
    // Web Audio API Synth para un "Ding" elegante
    function playNotificationSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
            oscillator.frequency.exponentialRampToValueAtTime(880.00, audioCtx.currentTime + 0.1); // A5
            
            gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
            
            oscillator.start(audioCtx.currentTime);
            oscillator.stop(audioCtx.currentTime + 0.5);
        } catch(e) { console.log("Audio bloqueado"); }
    }
    
    if(chatContainer && chatInput && sendBtn) {
        window.renderMessages = function() {
            chatContainer.innerHTML = '';
            if(messages.length === 0) {
                chatContainer.innerHTML = '<p style="text-align:center; color:#ccc; margin-top:20px;">No hay mensajes aún. ¡Escribe el primero!</p>';
            }
            messages.forEach(msg => {
                const div = document.createElement('div');
                
                const isMine = msg.senderRole === currentRole;
                div.className = `chat-bubble ${isMine ? 'sent' : 'received'}`;
                
                if(!isMine) {
                    const nameTag = document.createElement('div');
                    nameTag.className = 'chat-sender-name';
                    nameTag.textContent = msg.senderRole === 'admin' ? 'Andrea' : 'Aleja';
                    div.appendChild(nameTag);
                }

                const textSpan = document.createElement('span');
                textSpan.textContent = msg.text;
                div.appendChild(textSpan);

                // Botón de eliminar (solo admin o el dueño del mensaje)
                if (currentRole === 'admin' || isMine) {
                    const delBtn = document.createElement('button');
                    delBtn.className = 'delete-msg-btn';
                    delBtn.innerHTML = '×';
                    delBtn.title = 'Eliminar mensaje';
                    delBtn.onclick = async () => {
                        if(confirm("¿Seguro que quieres eliminar este mensaje?")) {
                            messages = messages.filter(m => m.timestamp !== msg.timestamp);
                            try {
                                await set(chatRef, { messages: messages });
                            } catch(err) {
                                alert("Error al eliminar mensaje en la nube.");
                            }
                        }
                    };
                    div.appendChild(delBtn);
                }

                chatContainer.appendChild(div);
            });
            chatContainer.scrollTop = chatContainer.scrollHeight;
        };

        // Listen for Realtime Chat Updates
        onValue(chatRef, (snapshot) => {
            if (snapshot.exists()) {
                messages = snapshot.val().messages || [];
            } else {
                messages = [];
            }
            
            // Reproducir sonido si hay un mensaje nuevo y no es mío
            if (messages.length > previousMessageCount && previousMessageCount !== 0) {
                const lastMsg = messages[messages.length - 1];
                if (lastMsg.senderRole !== currentRole) {
                    playNotificationSound();
                }
            }
            previousMessageCount = messages.length;
            
            renderMessages();
        });

        async function sendMessage() {
            const text = chatInput.value.trim();
            if(!text || !currentRole) return;
            
            const newMsg = { text: text, senderRole: currentRole, timestamp: new Date().getTime() };
            messages.push(newMsg);
            renderMessages();
            chatInput.value = '';
            
            try {
                await set(chatRef, { messages: messages });
            } catch(err) {
                console.error(err);
                alert("Error enviando mensaje. Verifica tu conexión.");
            }
        }

        sendBtn.addEventListener('click', sendMessage);
        chatInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') sendMessage() });
    }

    // --- 5. FLOATING LINEAR STARS ---
    const starsContainer = document.getElementById('stars-container');
    if(starsContainer) {
        const starSVG = `
            <svg class="linear-star" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
        `;

        function createStar() {
            const starEl = document.createElement('div');
            starEl.innerHTML = starSVG;
            const svg = starEl.querySelector('svg');
            
            const size = Math.random() * 15 + 15; 
            const left = Math.random() * 100;
            const duration = Math.random() * 8 + 10; 
            const delay = Math.random() * 5;
            
            svg.style.width = `${size}px`;
            svg.style.height = `${size}px`;
            svg.style.left = `${left}vw`;
            svg.style.animationDuration = `${duration}s`;
            svg.style.animationDelay = `${delay}s`;
            
            starsContainer.appendChild(svg);
            setTimeout(() => {
                if(svg.parentNode) svg.parentNode.removeChild(svg);
                createStar();
            }, (duration + delay) * 1000);
        }

        for(let i = 0; i < 20; i++) { createStar(); }
    }
});
