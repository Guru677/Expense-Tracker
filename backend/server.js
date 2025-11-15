require("dotenv").config(); // Load environment variables

console.log("MONGO_URI from .env:", process.env.MONGO_URI); // Debugging output



const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");


const app = express();
app.use(express.json());
app.use(cors());

// Debugging Log: Ensure environment variables are loaded
console.log("MONGO_URI from .env:", process.env.MONGO_URI);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Connected to MongoDB"))
.catch(err => {
    console.error("MongoDB Connection Error:", err);
    process.exit(1); 
});

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true }
});
const User = mongoose.model("User", userSchema);

const expenseSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, required: true }
});
const Expense = mongoose.model("Expense", expenseSchema);

// Middleware to Verify Authentication
function authenticate(req, res, next) {
    const token = req.headers.authorization;
    if (!token) return res.status(401).json({ success: false, message: "Unauthorized. Token missing." });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // Attach user details to request
        next();
    } catch (error) {
        res.status(403).json({ success: false, message: "Invalid token" });
    }
}

// **USER AUTHENTICATION ROUTES**

// **Signup Route**
app.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.json({ success: false, message: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ name, email, password: hashedPassword });
        await newUser.save();

        res.json({ success: true, message: "User registered successfully!" });
    } catch (error) {
        console.error("Signup Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
    }
});

// **Login Route**
app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: "Email and password are required" });
        }

        const user = await User.findOne({ email });
        if (user && await bcrypt.compare(password, user.password)) {
            const token = jwt.sign({ userId: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: "1h" });
            res.json({ success: true, token });
        } else {
            res.status(401).json({ success: false, message: "Invalid email or password" });
        }
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
    }
});

// **Get User Profile**
app.get("/profile", authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        res.json({ success: true, name: user.name, email: user.email });
    } catch (error) {
        console.error("Profile Fetch Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
    }
});

// **EXPENSE ROUTES**

// **Add Expense (Authenticated)**
app.post("/expenses", authenticate, async (req, res) => {
    try {
        const { category, amount, date } = req.body;
        if (!category || !amount || !date) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        const newExpense = new Expense({ userId: req.user.userId, category, amount, date });
        await newExpense.save();

        res.json({ success: true, message: "Expense added successfully!" });
    } catch (error) {
        console.error("Expense Add Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
    }
});

// **Get Expenses (Authenticated)**
app.get("/expenses", authenticate, async (req, res) => {
    try {
        const expenses = await Expense.find({ userId: req.user.userId });
        res.json(expenses);
    } catch (error) {
        console.error("Expense Fetch Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
    }
});

// **Delete Expense (Authenticated)**
app.delete("/expenses/:id", authenticate, async (req, res) => {
    try {
        const expense = await Expense.findById(req.params.id);
        if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });

        if (expense.userId.toString() !== req.user.userId) {
            return res.status(403).json({ success: false, message: "Unauthorized action" });
        }

        await Expense.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Expense deleted successfully!" });
    } catch (error) {
        console.error("Expense Delete Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
    }
});

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/expenseTrackerDB";

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
.then(() => console.log("Connected to MongoDB"))
.catch(err => {
    console.error("MongoDB Connection Error:", err);
    process.exit(1);
});


// **Start Server**
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
