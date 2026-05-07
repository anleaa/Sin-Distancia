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
        
        // Refresh chat immediately so it renders correct right/left alignment based on new role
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

    // --- 2. ADMIN MODE (Photo Uploads via LocalStorage) ---
    // Handle Image Uploads for the 6 pins
    const totalPins = 6;
    for(let i = 1; i <= totalPins; i++) {
        const fileInput = document.getElementById(`file-${i}`);
        const imgEl = document.getElementById(`pin-img-${i}`);
        if(!imgEl) continue;

        // Load existing image if any
        const savedImg = localStorage.getItem(`bff_pin_${i}`);
        if(savedImg) {
            imgEl.src = savedImg;
            imgEl.classList.add('loaded');
        }

        if(fileInput) {
            fileInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = function(event) {
                    const base64Data = event.target.result;
                    compressImage(base64Data, 600, function(compressedBase64) {
                        imgEl.src = compressedBase64;
                        imgEl.classList.add('loaded');
                        try {
                            localStorage.setItem(`bff_pin_${i}`, compressedBase64);
                        } catch (err) {
                            alert("La imagen es muy pesada para guardar en el navegador.");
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
            callback(canvas.toDataURL('image/jpeg', 0.8));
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

    // --- 4. CHAT LOGIC ---
    const chatContainer = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    
    if(chatContainer && chatInput && sendBtn) {
        let messages = JSON.parse(localStorage.getItem('bff_chat') || '[]');
        
        // Expose renderMessages to global scope so login can call it
        window.renderMessages = function() {
            chatContainer.innerHTML = '';
            if(messages.length === 0) {
                chatContainer.innerHTML = '<p style="text-align:center; color:#ccc; margin-top:20px;">No hay mensajes aún. ¡Escribe el primero!</p>';
            }
            messages.forEach(msg => {
                const div = document.createElement('div');
                
                // Si el mensaje lo envió el rol actual, va a la derecha (sent)
                // Si lo envió el otro rol, va a la izquierda (received)
                const isMine = msg.senderRole === currentRole;
                div.className = `chat-bubble ${isMine ? 'sent' : 'received'}`;
                
                // Add name tag if it's received
                if(!isMine) {
                    const nameTag = document.createElement('div');
                    nameTag.className = 'chat-sender-name';
                    nameTag.textContent = msg.senderRole === 'admin' ? 'Andrea' : 'Aleja';
                    div.appendChild(nameTag);
                }

                const textSpan = document.createElement('span');
                textSpan.textContent = msg.text;
                div.appendChild(textSpan);

                chatContainer.appendChild(div);
            });
            chatContainer.scrollTop = chatContainer.scrollHeight;
        };

        renderMessages();

        function sendMessage() {
            const text = chatInput.value.trim();
            if(!text || !currentRole) return;
            
            messages.push({ 
                text: text, 
                senderRole: currentRole 
            });
            localStorage.setItem('bff_chat', JSON.stringify(messages));
            chatInput.value = '';
            renderMessages();
        }

        sendBtn.addEventListener('click', sendMessage);
        chatInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') sendMessage() });
    }

    // --- 5. FLOATING LINEAR STARS ---
    const starsContainer = document.getElementById('stars-container');
    if(starsContainer) {
        // Beautiful SVG Star path
        const starSVG = `
            <svg class="linear-star" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
        `;

        function createStar() {
            const starEl = document.createElement('div');
            starEl.innerHTML = starSVG;
            const svg = starEl.querySelector('svg');
            
            if(Math.random() > 0.5) {
                svg.classList.add('purple');
            }
            
            const size = Math.random() * 15 + 15; // 15px to 30px
            const left = Math.random() * 100;
            const duration = Math.random() * 8 + 10; // Slower floating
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
