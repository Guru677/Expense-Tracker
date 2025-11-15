const mongoose = require("mongoose");

const TransactionSchema = new mongoose.Schema({
    userId: mongoose.Schema.Types.ObjectId,
    type: { type: String, enum: ["income", "expense"] },
    category: String,
    amount: Number,
    date: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Transaction", TransactionSchema);
