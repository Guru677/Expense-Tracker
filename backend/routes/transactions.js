const express = require("express");
const Transaction = require("../models/Transaction");
const jwt = require("jsonwebtoken");

const router = express.Router();

const authenticate = (req, res, next) => {
    const token = req.header("Authorization");
    if (!token) return res.status(401).json({ error: "Access denied" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch {
        res.status(401).json({ error: "Invalid token" });
    }
};

router.post("/", authenticate, async (req, res) => {
    const { type, category, amount } = req.body;
    const transaction = new Transaction({ userId: req.userId, type, category, amount });
    await transaction.save();
    res.json(transaction);
});

router.get("/", authenticate, async (req, res) => {
    const transactions = await Transaction.find({ userId: req.userId });
    res.json(transactions);
});

module.exports = router;
