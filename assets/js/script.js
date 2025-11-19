// Dark mode detection
if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.classList.add('dark');
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
    if (event.matches) {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
});

// Language switching
let currentLang = localStorage.getItem('currentLang') || 'vi'; // Initialize from local storage or default to 'vi'

function switchLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('currentLang', lang); // Store language preference

    // Update lang buttons
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.lang === lang) {
            btn.classList.add('active');
        }
    });

    // Hide all language content
    document.querySelectorAll('.lang-content').forEach(el => {
        el.classList.remove('active', 'active-inline');
    });

    // Show selected language content
    document.querySelectorAll(`.lang-${lang}`).forEach(el => {
        if (el.style.display === 'inline' || window.getComputedStyle(el.parentElement).display === 'inline') {
            el.classList.add('active-inline');
        } else {
            el.classList.add('active');
        }
    });

    // Update chat input placeholder
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.placeholder = lang === 'vi' ? 'Nhập tin nhắn...' : 'Type a message...';
    }
}

// Mobile menu toggle
function toggleMobileMenu() {
    const navMenu = document.querySelector('.nav-menu');
    navMenu.classList.toggle('active');
}

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }

    // Update active nav link
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (scrollY >= sectionTop - 100) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
});

// Intersection Observer for scroll animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);

document.querySelectorAll('.observe').forEach(el => {
    observer.observe(el);
});

// Smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });

            // Close mobile menu if open
            const navMenu = document.querySelector('.nav-menu');
            navMenu.classList.remove('active');
        }
    });
});

// Parallax effect
window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const floatingIcons = document.querySelectorAll('.floating-icon');
    floatingIcons.forEach((icon, index) => {
        const speed = 0.1 + (index * 0.05);
        icon.style.transform = `translateY(${scrolled * speed}px)`;
    });
});

// Chatbot functions
function toggleChat() {
    const chatModal = document.getElementById('chatModal');
    chatModal.classList.toggle('active');

    if (chatModal.classList.contains('active')) {
        document.getElementById('chatInput').focus();
    }
}

// Register Poe handler for AI responses
if (window.Poe && window.Poe.registerHandler) {
    window.Poe.registerHandler("chat-handler", (result, context) => {
        const msg = result.responses[0];
        const messagesContainer = document.getElementById('chatMessages');
        const sendBtn = document.getElementById('sendBtn');

        // Remove typing indicator if exists
        const typingIndicator = messagesContainer.querySelector('.typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }

        if (msg.status === "error") {
            addMessage(currentLang === 'vi' ? "Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại." : "Sorry, an error occurred. Please try again.", 'ai');
            sendBtn.disabled = false;
        } else if (msg.status === "incomplete") {
            // Update or create AI message with streaming content
            let aiMessage = messagesContainer.querySelector('.ai-message-streaming');
            if (!aiMessage) {
                aiMessage = document.createElement('div');
                aiMessage.className = 'chat-message ai ai-message-streaming';
                messagesContainer.appendChild(aiMessage);
            }
            aiMessage.textContent = msg.content;
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        } else if (msg.status === "complete") {
            // Replace streaming message with final content
            let aiMessage = messagesContainer.querySelector('.ai-message-streaming');
            if (aiMessage) {
                aiMessage.classList.remove('ai-message-streaming');
                aiMessage.textContent = msg.content;
            } else {
                addMessage(msg.content, 'ai');
            }
            sendBtn.disabled = false;
        }
    });
}

function addMessage(text, sender) {
    const messagesContainer = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;
    messageDiv.textContent = text;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addTypingIndicator() {
    const messagesContainer = document.getElementById('chatMessages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message ai typing-indicator';
    typingDiv.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    const sendBtn = document.getElementById('sendBtn');

    if (!message) return;

    // Add user message
    addMessage(message, 'user');
    input.value = '';

    // Disable send button
    sendBtn.disabled = true;

    // Add typing indicator
    addTypingIndicator();

    try {
        // Use Poe Embed API to send message to Claude
        if (window.Poe && window.Poe.sendUserMessage) {
            await window.Poe.sendUserMessage(
                `@Claude-Sonnet-4.5 ${message}`,
                {
                    handler: "chat-handler",
                    stream: true,
                    openChat: false
                }
            );
        } else {
            // Fallback if Poe API not available
            const messagesContainer = document.getElementById('chatMessages');
            const typingIndicator = messagesContainer.querySelector('.typing-indicator');
            if (typingIndicator) {
                typingIndicator.remove();
            }
            addMessage(currentLang === 'vi' ? "Xin lỗi, chatbot hiện không khả dụng." : "Sorry, chatbot is currently unavailable.", 'ai');
            sendBtn.disabled = false;
        }
    } catch (error) {
        const messagesContainer = document.getElementById('chatMessages');
        const typingIndicator = messagesContainer.querySelector('.typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
        addMessage(currentLang === 'vi' ? "Đã có lỗi xảy ra. Vui lòng thử lại." : "An error occurred. Please try again.", 'ai');
        sendBtn.disabled = false;
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}
// Initialize language on page load
document.addEventListener('DOMContentLoaded', () => {
    switchLanguage(currentLang); // Call switchLanguage on page load to set initial state
    // Set initial placeholder for chat input if it exists
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.placeholder = currentLang === 'vi' ? 'Nhập tin nhắn...' : 'Type a message...';
    }
});