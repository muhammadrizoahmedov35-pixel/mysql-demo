
const identity = document.getElementById("identity");
const dashboard = document.getElementById("dashboard");
const messagesBox = document.getElementById("messages");
const usersBox = document.getElementById("users");
const stats = document.getElementById("stats");

let myRole = "";
let myUsername = "";

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Server xatosi");
  }

  return data;
}

async function postAction(action, data) {
  return api("/api/admin?action=" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
}

function makeButton(text, className, callback) {
  const button = document.createElement("button");
  button.textContent = text;
  button.className = className;
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await callback();
      await loadData();
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  });
  return button;
}

async function checkAdmin() {
  try {
    const result = await api("/api/auth?action=me");

    if (!result.authenticated || !result.user) {
      location.replace("/login.html");
      return;
    }

    myRole = result.user.role;
    myUsername = result.user.username;

    if (!["admin", "superadmin"].includes(myRole)) {
      identity.textContent = "⛔ Admin huquqi yo‘q";
      return;
    }

    identity.textContent =
      result.user.display_name + " • " + myRole;

    dashboard.classList.remove("hidden");
    await loadData();
  } catch {
    identity.textContent = "Login talab qilinadi yoki server xatosi";
  }
}

async function loadData() {
  try {
    const [messages, users] = await Promise.all([
      api("/api/admin?action=messages"),
      api("/api/admin?action=users")
    ]);

    stats.textContent =
      "Ko‘rsatilgan foydalanuvchilar: " + users.length +
      " | Ko‘rsatilgan xabarlar: " + messages.length;

    messagesBox.replaceChildren();
    usersBox.replaceChildren();

    if (!messages.length) {
      messagesBox.textContent = "Xabarlar yo‘q.";
    }

    messages.forEach(item => {
      const card = document.createElement("div");
      card.className = "item";

      const title = document.createElement("div");
      title.className = "item-title";
      title.textContent = item.display_name + " (@" + item.username + ")";

      const text = document.createElement("div");
      text.className = "item-text";
      text.textContent = item.message;

      const actions = document.createElement("div");
      actions.className = "actions";

      actions.appendChild(makeButton(
        "🗑️ O‘chirish",
        "danger",
        async () => {
          if (!confirm("Xabarni o‘chirasizmi?")) return;
          await postAction("delete-message", { id: item.id });
        }
      ));

      card.append(title, text, actions);
      messagesBox.appendChild(card);
    });

    if (!users.length) {
      usersBox.textContent = "Foydalanuvchilar yo‘q.";
    }

    users.forEach(user => {
      const card = document.createElement("div");
      card.className = "item";

      const title = document.createElement("div");
      title.className = "item-title";
      title.textContent =
        user.display_name + " (@" + user.username + ")";

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent =
        "Rol: " + user.role +
        " | Holat: " + (user.is_blocked ? "Bloklangan" : "Faol");

      const actions = document.createElement("div");
      actions.className = "actions";

      const isSelf = user.username === myUsername;
      const canBlock = !isSelf &&
        user.role !== "superadmin" &&
        (myRole === "superadmin" || user.role === "user");

      if (canBlock) {
        actions.appendChild(makeButton(
          user.is_blocked ? "✅ Blokdan chiqarish" : "🚫 Bloklash",
          user.is_blocked ? "secondary" : "danger",
          async () => {
            const blocked = !Boolean(user.is_blocked);
            if (!confirm(blocked
              ? "Foydalanuvchini bloklaysizmi?"
              : "Blokdan chiqarasizmi?")) return;

            await postAction("block-user", {
              id: user.id,
              blocked
            });
          }
        ));
      }

      if (myRole === "superadmin" &&
          !isSelf && user.role !== "superadmin") {
        actions.appendChild(makeButton(
          user.role === "admin"
            ? "⬇️ Adminlikni olish"
            : "🛡️ Admin qilish",
          "secondary",
          async () => {
            const role = user.role === "admin" ? "user" : "admin";
            if (!confirm("Rolni " + role + " ga o‘zgartirasizmi?")) return;
            await postAction("set-role", { id: user.id, role });
          }
        ));
      }

      card.append(title, meta, actions);
      usersBox.appendChild(card);
    });

  } catch (error) {
    stats.textContent = "Xatolik: " + error.message;
  }
}

document.getElementById("refresh")
  .addEventListener("click", loadData);

checkAdmin();
