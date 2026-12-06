
const express = require("express");
const bcrypt = require("bcrypt");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const dotenv = require("dotenv");
const db = require("./db");
const rateLimit = require("express-rate-limit");

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// MySQL session store
const sessionStore = new MySQLStore({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    createDatabaseTable: true
});

// Session configuration
app.use(
    session({
        key: "secure_login_session",
        secret: process.env.SESSION_SECRET,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 1000 * 60 * 30
        }
    })
);

// Test route
app.get("/api/status", (req, res) => {
    res.json({ message: "Secure Login System server is running!" });
});

// REGISTER
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
    return res.status(400).json({
        message: "All fields are required."
    });
}

if (name.length < 3 || name.length > 100) {
    return res.status(400).json({
        message: "Name must contain 3 to 100 characters."
    });
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailPattern.test(email)) {
    return res.status(400).json({
        message: "Please enter a valid email address."
    });
}

if (password.length < 8 || password.length > 72) {
    return res.status(400).json({
        message: "Password must contain 8 to 72 characters."
    });
}

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        const checkSql = "SELECT id FROM users WHERE email = ?";

        db.query(checkSql, [email], async (err, results) => {
            if (err) {
                return res.status(500).json({
                    message: "Database error."
                });
            }

            if (results.length > 0) {
                return res.status(409).json({
                    message: "Email already registered."
                });
            }

            const hashedPassword = await bcrypt.hash(password, 12);

            const insertSql =
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";

            db.query(
                insertSql,
                [name, email, hashedPassword],
                (err) => {
                    if (err) {
                        return res.status(500).json({
                            message: "Registration failed."
                        });
                    }

                    res.status(201).json({
                        message: "Registration successful!"
                    });
                }
            );
        });
    } catch (error) {
        res.status(500).json({
            message: "Something went wrong."
        });
    }
});
// Login rate limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: {
        message: "Too many login attempts. Please try again after 15 minutes."
    },
    standardHeaders: true,
    legacyHeaders: false
});

app.use("/api/login", loginLimiter);

// LOGIN
app.post("/api/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
    return res.status(400).json({
        message: "Email and password are required."
    });
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailPattern.test(email)) {
    return res.status(400).json({
        message: "Please enter a valid email address."
    });
}

if (password.length > 72) {
    return res.status(400).json({
        message: "Invalid password length."
    });
}

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email], async (err, results) => {
        if (err) {
            return res.status(500).json({
                message: "Database error."
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = results[0];
        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        req.session.regenerate((err) => {
            if (err) {
                return res.status(500).json({
                    message: "Could not create session."
                });
            }

            req.session.userId = user.id;
            req.session.userName = user.name;

            res.json({
                message: "Login successful!",
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email
                }
            });
        });
    });
});

// CHECK LOGIN SESSION
app.get("/api/dashboard", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    res.json({
        message: "Welcome to your dashboard!",
        name: req.session.userName
    });
});

// LOGOUT
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: "Logout failed."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logged out successfully."
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
