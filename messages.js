document.addEventListener("DOMContentLoaded", async function() {
    const themeToggle = document.getElementById("messages-theme-toggle");
    function applyMessagesTheme(theme) {
        const selected = theme === "light" ? "light" : "dark";
        document.documentElement.dataset.theme = selected;
        if (themeToggle) {
            const useLight = selected === "dark";
            themeToggle.textContent = useLight ? "Use Light Mode" : "Use Dark Mode";
            themeToggle.setAttribute("aria-label", "Switch to " + (useLight ? "light" : "dark") + " mode");
            themeToggle.setAttribute("aria-pressed", String(selected === "light"));
        }
    }
    let savedTheme = "dark";
    try { savedTheme = localStorage.getItem("gdson-theme") === "light" ? "light" : "dark"; } catch (_) {}
    applyMessagesTheme(savedTheme);
    if (themeToggle) themeToggle.addEventListener("click", function() {
        const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        applyMessagesTheme(nextTheme);
        try { localStorage.setItem("gdson-theme", nextTheme); } catch (_) {}
    });

    const items = document.getElementById("conversation-items");
    const messageList = document.getElementById("admin-chat-messages");
    const replyForm = document.getElementById("admin-chat-form");
    const status = document.getElementById("admin-chat-status");
    const search = document.getElementById("conversation-search");
    let services, conversations = [], activeId = "", stopConversation, stopMessages;
    const fs = function() { return services.firestoreSdk; };
    function setStatus(text) { status.textContent = text || ""; }
    function messageText(data) {
        return String(data.text || data.message || data.messageText || data.content || data.body || "");
    }
    function showConversations() {
        const query = (search.value || "").trim().toLowerCase();
        const matching = conversations.filter(function(data) {
            return String(data.name || "Customer").toLowerCase().includes(query) || String(data.email || "").toLowerCase().includes(query);
        });
        items.replaceChildren();
        const count = document.getElementById("conversation-count");
        if (count) count.textContent = conversations.length + " conversation" + (conversations.length === 1 ? "" : "s");
        if (!matching.length) {
            const empty = document.createElement("div"); empty.className = "no-conversations";
            empty.innerHTML = "<span>💬</span><h3>No conversations yet</h3><p>Messages from your customers will appear here.</p>";
            items.appendChild(empty); return;
        }
        matching.forEach(function(data) {
            const button = document.createElement("button"); button.type = "button";
            button.className = "conversation-item" + (data.id === activeId ? " is-active" : "");
            const avatar = document.createElement("span"); avatar.className = "conversation-avatar"; avatar.textContent = (data.name || "C").slice(0, 1).toUpperCase();
            const details = document.createElement("span"); details.className = "conversation-details";
            const name = document.createElement("strong"); name.textContent = data.name || "Customer";
            const preview = document.createElement("span"); preview.textContent = data.lastMessage || data.email || "New conversation";
            details.append(name, preview); button.append(avatar, details);
            if (data.unreadForAdmin > 0) { const badge = document.createElement("span"); badge.className = "conversation-unread"; badge.textContent = data.unreadForAdmin; button.appendChild(badge); }
            button.addEventListener("click", function() { openConversation(data); }); items.appendChild(button);
        });
    }
    function renderMessages(snapshot) {
        messageList.replaceChildren();
        if (snapshot.empty) { messageList.textContent = "No messages yet. Send a reply to start the conversation."; return; }
        snapshot.docs.forEach(function(docSnap) {
            const data = docSnap.data();
            const row = document.createElement("div"); row.className = "admin-message-row " + (data.senderRole === "admin" ? "from-admin" : "from-customer");
            const bubble = document.createElement("article"); bubble.className = "admin-message-bubble";
            const body = document.createElement("p"); body.textContent = messageText(data);
            const meta = document.createElement("small"); meta.textContent = data.senderRole === "admin" ? "You" : (data.senderRole === "customer" ? "Customer" : "Support");
            bubble.append(body, meta); row.appendChild(bubble); messageList.appendChild(row);
        });
        messageList.scrollTop = messageList.scrollHeight;
    }
    async function markOpened(snapshot, ref) {
        const unseen = snapshot.docs.filter(function(item) { const d = item.data(); return d.senderRole === "customer" && d.adminRead !== true; });
        if (!unseen.length) return;
        const batch = fs().writeBatch(services.db);
        unseen.forEach(function(item) { batch.update(item.ref, { adminRead: true, adminReadAt: fs().serverTimestamp() }); });
        batch.update(ref, { unreadForAdmin: 0 });
        try { await batch.commit(); } catch (error) { console.error("Could not mark customer messages read:", error); }
    }
    function openConversation(data) {
        activeId = data.id; showConversations();
        const ref = fs().doc(services.db, "supportConversations", data.id);
        document.getElementById("admin-chat-customer").textContent = data.name || "Customer";
        document.getElementById("admin-chat-account").textContent = data.email || "Authenticated customer";
        replyForm.hidden = false; setStatus("");
        if (stopMessages) stopMessages();
        const q = fs().query(fs().collection(ref, "messages"), fs().orderBy("createdAt", "asc"));
        stopMessages = fs().onSnapshot(q, function(snapshot) { renderMessages(snapshot); markOpened(snapshot, ref); }, function(error) { console.error(error); setStatus("Could not load this conversation."); });
    }
    search.addEventListener("input", showConversations);
    replyForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        const text = document.getElementById("admin-chat-input").value.trim();
        if (!text || !activeId) return;
        const button = replyForm.querySelector("button"); button.disabled = true;
        try {
            const ref = fs().doc(services.db, "supportConversations", activeId);
            await fs().runTransaction(services.db, async function(transaction) {
                const parent = await transaction.get(ref);
                const data = parent.data() || {};
                const messageRef = fs().doc(fs().collection(ref, "messages"));
                transaction.set(messageRef, { text: text, senderUid: services.auth.currentUser.uid, senderRole: "admin", createdAt: fs().serverTimestamp(), delivered: true, adminRead: true, customerRead: false });
                transaction.set(ref, { lastMessage: text, lastSender: "admin", updatedAt: fs().serverTimestamp(), unreadForCustomer: (Number(data.unreadForCustomer) || 0) + 1 }, { merge: true });
            });
            document.getElementById("admin-chat-input").value = ""; setStatus("");
        } catch (error) {
            console.error("Admin reply failed:", error.code, error);
            setStatus(error.code === "permission-denied"
                ? "Firebase denied the reply. Check that the published rules allow admin replies."
                : "Reply not sent (" + (error.code || "unknown error") + "). Check the connection and try again.");
        }
        finally { button.disabled = false; }
    });
    try {
        services = await window.firebaseReady;
        const user = await new Promise(function(resolve, reject) {
            const unsubscribe = services.authSdk.onAuthStateChanged(services.auth, function(next) { unsubscribe(); resolve(next); }, reject);
        });
        if (!user || user.uid !== window.GDSON_ADMIN_UID) { window.location.replace("admin.html"); return; }
        const q = fs().query(fs().collection(services.db, "supportConversations"), fs().orderBy("updatedAt", "desc"));
        stopConversation = fs().onSnapshot(q, function(snapshot) {
            conversations = snapshot.docs.map(function(item) { return { id: item.id, ...item.data() }; });
            showConversations();
            const totalUnread = conversations.reduce(function(total, item) { return total + (Number(item.unreadForAdmin) || 0); }, 0);
            document.querySelectorAll("#messages-unread-badge").forEach(function(badge) { badge.hidden = totalUnread === 0; badge.textContent = totalUnread > 99 ? "99+" : String(totalUnread); });
        }, function(error) { console.error("Conversation listener failed:", error); setStatus("Could not load conversations. Check Firestore rules."); });
    } catch (error) { console.error("Admin messages could not initialize:", error); setStatus("Firebase could not connect."); }
    window.addEventListener("beforeunload", function() { if (stopConversation) stopConversation(); if (stopMessages) stopMessages(); });
});
