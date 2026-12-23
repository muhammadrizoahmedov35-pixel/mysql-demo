
  const myName = document.getElementById("myName");
  const adminLink = document.getElementById("adminLink");
  const messageForm = document.getElementById("messageForm");
  const messageInput = document.getElementById("messageInput");
  const messageList = document.getElementById("messageList");
  const sendButton = document.getElementById("sendButton");
  const sendStatus = document.getElementById("sendStatus");

  async function checkLogin() {
    try {
      const response = await fetch("/api/auth?action=me", {
        credentials: "same-origin",
        cache: "no-store"
      });

      if (!response.ok) {
        window.location.replace("/login.html");
        return;
      }

      const data = await response.json();

      if (!data.authenticated || !data.user) {
        window.location.replace("/login.html");
        return;
      }

      myName.textContent = data.user.display_name;

      if (["admin", "superadmin"].includes(data.user.role)) {
        adminLink.classList.remove("hidden");
      }

      messageForm.classList.remove("hidden");
      await loadMessages();

    } catch {
      myName.textContent = "Serverga ulanib bo‘lmadi";
      messageForm.classList.add("hidden");
    }
  }

  async function loadMessages() {
    try {
      const response = await fetch("/api/legacy-messages", {
        cache: "no-store"
      });

      if (!response.ok) throw new Error();

      const messages = await response.json();
      messageList.replaceChildren();

      if (messages.length === 0) {
        const empty = document.createElement("p");
        empty.className = "status";
        empty.textContent = "Hali xabarlar yo‘q ✨";
        messageList.appendChild(empty);
        return;
      }

      messages.forEach(item => {
        const card = document.createElement("div");
        card.className = "message";

        const name = document.createElement("div");
        name.className = "message-name";
        name.textContent = "✦ " + item.display_name;

        const text = document.createElement("div");
        text.className = "message-text";
        text.textContent = item.message;

        const date = document.createElement("div");
        date.className = "date";

        const parsedDate = new Date(item.created_at);
        date.textContent = Number.isNaN(parsedDate.getTime())
          ? ""
          : parsedDate.toLocaleString("uz-UZ", {
              timeZone: "Europe/Istanbul",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            });

        card.append(name, text, date);
        messageList.appendChild(card);
      });

    } catch {
      messageList.textContent =
        "Xabarlarni yuklashda xatolik yuz berdi.";
    }
  }

  messageForm.addEventListener("submit", async event => {
    event.preventDefault();

    const message = messageInput.value.trim();
    if (!message || message.length > 1000) return;

    sendButton.disabled = true;
    sendStatus.textContent = "Yuborilmoqda...";

    try {
      const response = await fetch("/api/legacy-messages", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Xatolik");
      }

      messageInput.value = "";
      sendStatus.textContent = "Xabar yuborildi! ✅";
      await loadMessages();

    } catch (error) {
      sendStatus.textContent = error.message;
    } finally {
      sendButton.disabled = false;
    }
  });

  document.getElementById("refresh")
    .addEventListener("click", loadMessages);

  document.getElementById("logout")
    .addEventListener("click", async () => {
      try {
        const response = await fetch("/api/auth?action=logout", {
          method: "POST",
          credentials: "same-origin"
        });
        if (!response.ok) throw new Error();
        window.location.replace("/login.html");
      } catch {
        sendStatus.textContent =
          "Chiqishda xatolik. Qayta urinib ko‘ring.";
      }
    });

  messageForm.classList.add("hidden");
  checkLogin();
