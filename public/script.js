
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");

        try {
            const response = await fetch("/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            message.textContent = data.message;

            if (response.ok) {
                registerForm.reset();

                setTimeout(() => {
                    window.location.href = "index.html";
                }, 1500);
            }
        } catch (error) {
            message.textContent = "Unable to connect to server.";
        }
    });
}


// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            message.textContent = data.message;

            if (response.ok) {
                window.location.href = "dashboard.html";
            }
        } catch (error) {
            message.textContent = "Unable to connect to server.";
        }
    });
}


// DASHBOARD SESSION CHECK
const welcomeMessage = document.getElementById("welcomeMessage");

if (welcomeMessage) {
    fetch("/api/dashboard")
        .then(async (response) => {
            if (!response.ok) {
                window.location.href = "index.html";
                return null;
            }

            return response.json();
        })
        .then((data) => {
            if (data) {
                welcomeMessage.textContent =
                    "Welcome, " + data.name + "!";
            }
        })
        .catch(() => {
            window.location.href = "index.html";
        });
}


// LOGOUT
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        try {
            const response = await fetch("/api/logout", {
                method: "POST"
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
                window.location.href = "index.html";
            }
        } catch (error) {
            alert("Unable to connect to server.");
        }
    });
}
