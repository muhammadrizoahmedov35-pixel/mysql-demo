
    let registerMode = false;

    const form = document.getElementById("form");
    const nameField = document.getElementById("nameField");
    const displayName = document.getElementById("displayName");
    const username = document.getElementById("username");
    const password = document.getElementById("password");
    const submit = document.getElementById("submit");
    const switchButton = document.getElementById("switch");
    const errorBox = document.getElementById("error");
    const subtitle = document.getElementById("subtitle");

    function setMode(register) {
      registerMode = register;
      nameField.classList.toggle("hidden", !register);
      displayName.required = register;
      password.autocomplete = register
        ? "new-password"
        : "current-password";

      submit.textContent = register
        ? "Ro‘yxatdan o‘tish ✨"
        : "Kirish 🚀";

      switchButton.textContent = register
        ? "Akkauntingiz bormi? Kirish"
        : "Akkauntingiz yo‘qmi? Ro‘yxatdan o‘ting";

      subtitle.textContent = register
        ? "Oceanus’da o‘z akkauntingizni yarating"
        : "Oceanus’ga xush kelibsiz!";

      errorBox.textContent = "";
    }

    switchButton.addEventListener("click", () => {
      setMode(!registerMode);
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      errorBox.textContent = "";
      submit.disabled = true;

      const action = registerMode ? "register" : "login";

      const data = {
        username: username.value.trim().toLowerCase(),
        password: password.value
      };

      if (registerMode) {
        data.display_name = displayName.value.trim();
      }

      try {
        const response = await fetch(
          "/api/auth?action=" + action,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify(data)
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Xatolik yuz berdi"
          );
        }

        if (registerMode) {
          password.value = "";
          setMode(false);
          errorBox.style.color = "#86efac";
          errorBox.textContent =
            "Akkaunt yaratildi! Endi login qiling.";
        } else {
          window.location.href = "/messages.html";
        }

      } catch (error) {
        errorBox.style.color = "#fca5a5";
        errorBox.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    });
  