/* Shared authenticated Firestore support chat for the storefront. */
(function() {
    const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8.4 8.4 0 0 1-8.5 8.4 8.8 8.8 0 0 1-3.7-.8L3 20l1.2-4.4a8.3 8.3 0 1 1 15.8-4.1Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/></svg>';
    const markup = '<div class="gdson-chat" id="gdson-chat"><section class="gdson-chat-panel" id="gdson-chat-panel" aria-label="Customer support chat" hidden>' +
        '<header class="gdson-chat-header"><div><strong>GDSON-SHOPPING</strong><span><i></i> Online · Support</span></div><button type="button" id="gdson-chat-close" aria-label="Close chat">×</button></header>' +
        '<div class="gdson-chat-messages" id="gdson-chat-messages" aria-live="polite"><p class="gdson-chat-welcome">Hi! How can we help you today?</p></div>' +
        '<p class="gdson-chat-status" id="gdson-chat-status" role="status"></p><form id="gdson-chat-form"><input id="gdson-chat-input" maxlength="2000" placeholder="Type a message…" aria-label="Message" autocomplete="off" required><button type="submit" aria-label="Send message">➤</button></form></section>' +
        '<button type="button" class="gdson-chat-launcher" id="gdson-chat-launcher" aria-label="Open customer support chat">' + icon + '<span>Chat with us</span></button></div>';
    if (document.body && !document.getElementById("gdson-chat")) document.body.insertAdjacentHTML("beforeend", markup);

    const panel = document.getElementById("gdson-chat-panel");
    const launcher = document.getElementById("gdson-chat-launcher");
    if (!panel || !launcher) return;
    const close = document.getElementById("gdson-chat-close");
    const list = document.getElementById("gdson-chat-messages");
    const form = document.getElementById("gdson-chat-form");
    const input = document.getElementById("gdson-chat-input");
    const status = document.getElementById("gdson-chat-status");
    let services, user, conversationId, stopMessages, conversationRef;

    function statusText(text) { status.textContent = text || ""; }
    function messageText(data) {
        return String(data.text || data.message || data.messageText || data.content || data.body || "");
    }
    function friendlyChatError(error) {
        console.error("Support chat error:", error && error.code, error);
        const code = error && error.code || "";
        if (code === "permission-denied") return "Firebase denied this chat action. Refresh the page and confirm the latest support chat rules are published.";
        if (code === "unauthenticated") return "Your sign-in expired. Sign in again, then retry your message.";
        if (code === "unavailable" || code === "auth/network-request-failed") return "Could not reach Firebase. Check your connection and try again.";
        if (code === "failed-precondition") return "Firestore is not ready for chat. Check that the Firestore database is enabled.";
        return "Chat error (" + (code || "unknown") + "). Check the browser console for details.";
    }
    function identity() {
        return { uid: user.uid, name: user.displayName || "Customer", email: user.email || "" };
    }
    function timeLabel(value) {
        const date = value && typeof value.toDate === "function" ? value.toDate() : new Date();
        return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }
    function appendLocalMessage(text, label) {
        const row = document.createElement("div"); row.className = "gdson-chat-row is-customer gdson-chat-local-message";
        const bubble = document.createElement("div"); bubble.className = "gdson-chat-bubble";
        const body = document.createElement("p"); body.textContent = text;
        const meta = document.createElement("small"); meta.textContent = label;
        bubble.append(body, meta); row.appendChild(bubble); list.appendChild(row); list.scrollTop = list.scrollHeight;
        return meta;
    }
    function markSeen(snapshot) {
        if (!user || !conversationRef || !snapshot || snapshot.empty) return;
        const fs = services.firestoreSdk;
        const unseen = snapshot.docs.filter(function(item) {
            const data = item.data(); return data.senderRole === "admin" && data.customerRead !== true;
        });
        if (!unseen.length) return;
        const batch = fs.writeBatch(services.db);
        unseen.forEach(function(item) { batch.update(item.ref, { customerRead: true, customerReadAt: fs.serverTimestamp() }); });
        batch.update(conversationRef, { unreadForCustomer: 0 });
        batch.commit().catch(function(error) { console.warn("Could not mark support messages seen:", error); });
    }
    function renderMessages(snapshot) {
        list.replaceChildren();
        if (snapshot.empty) {
            const welcome = document.createElement("p"); welcome.className = "gdson-chat-welcome";
            welcome.textContent = "Hi! How can we help you today?"; list.appendChild(welcome); return;
        }
        snapshot.docs.forEach(function(item) {
            const message = item.data();
            const row = document.createElement("div"); row.className = "gdson-chat-row " + (message.senderRole === "customer" ? "is-customer" : "is-admin");
            const bubble = document.createElement("div"); bubble.className = "gdson-chat-bubble";
            const body = document.createElement("p"); body.textContent = messageText(message);
            const meta = document.createElement("small");
            meta.textContent = timeLabel(message.createdAt) + (message.senderRole === "customer" ? (message.adminRead ? "  ✓✓ Seen" : "  ✓ Delivered") : "");
            bubble.append(body, meta); row.appendChild(bubble); list.appendChild(row);
        });
        list.scrollTop = list.scrollHeight;
        if (panel && !panel.hidden) markSeen(snapshot);
    }
    async function connectChat() {
        if (!user) {
            statusText("Please sign in to chat with support.");
            form.hidden = true;
            list.replaceChildren();
            const prompt = document.createElement("p"); prompt.className = "gdson-chat-welcome";
            prompt.textContent = "Sign in to send a message. Your account will be linked automatically."; list.appendChild(prompt);
            const link = document.createElement("a"); link.href = "index.html#signin"; link.className = "gdson-chat-login"; link.textContent = "Sign in"; list.appendChild(link);
            return;
        }
        form.hidden = false; statusText("");
        const fs = services.firestoreSdk;
        conversationId = user.uid;
        conversationRef = fs.doc(services.db, "supportConversations", conversationId);
        const profile = identity();
        await fs.setDoc(conversationRef, { ...profile, updatedAt: fs.serverTimestamp() }, { merge: true });
        if (stopMessages) stopMessages();
        const messagesQuery = fs.query(fs.collection(conversationRef, "messages"), fs.orderBy("createdAt", "asc"));
        stopMessages = fs.onSnapshot(messagesQuery, renderMessages, function(error) {
            console.error("Support chat listener failed:", error); statusText("Chat is unavailable. Please try again.");
        });
    }
    launcher.addEventListener("click", async function() {
        panel.hidden = !panel.hidden;
        launcher.setAttribute("aria-expanded", String(!panel.hidden));
        if (!panel.hidden) {
            try {
                if (!services) services = await window.firebaseReady;
                await connectChat();
                input.focus();
            } catch (error) {
                statusText(friendlyChatError(error));
            }
        }
    });
    close.addEventListener("click", function() { panel.hidden = true; launcher.setAttribute("aria-expanded", "false"); });
    form.addEventListener("submit", async function(event) {
        event.preventDefault();
        const text = input.value.trim(); if (!text || !user) return;
        const send = form.querySelector("button"); send.disabled = true;
        const pendingMeta = appendLocalMessage(text, "Sending…");
        try {
            if (!services) services = await window.firebaseReady;
            if (!conversationRef) await connectChat();
            const fs = services.firestoreSdk;
            await fs.runTransaction(services.db, async function(transaction) {
                const parent = await transaction.get(conversationRef);
                const data = parent.exists() ? parent.data() : {};
                const messageRef = fs.doc(fs.collection(conversationRef, "messages"));
                transaction.set(messageRef, { text: text, senderUid: user.uid, senderRole: "customer", createdAt: fs.serverTimestamp(), delivered: true, customerRead: true, adminRead: false });
                transaction.set(conversationRef, { ...identity(), lastMessage: text, lastSender: "customer", updatedAt: fs.serverTimestamp(), unreadForAdmin: (Number(data.unreadForAdmin) || 0) + 1 }, { merge: true });
            });
            input.value = ""; statusText("");
            pendingMeta.textContent = "✓ Delivered";
        } catch (error) {
            pendingMeta.textContent = "Not sent";
            pendingMeta.closest(".gdson-chat-bubble").classList.add("is-failed");
            statusText("Message not sent. " + friendlyChatError(error));
        }
        finally { send.disabled = false; }
    });
    window.firebaseReady.then(function(value) {
        services = value;
        services.authSdk.onAuthStateChanged(services.auth, async function(nextUser) {
            user = nextUser;
            if (!panel.hidden) await connectChat();
        });
    }).catch(function(error) { console.error("Support chat could not initialize:", error); });
})();
