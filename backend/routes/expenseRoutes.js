const express = require("express");
const Expense = require("../models/Expense");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();


// ======================
// ADD EXPENSE
// ======================
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { amount, category, note, date } = req.body;

    const expense = await Expense.create({
      user: req.user,
      amount,
      category,
      note,
      date
    });

    res.status(201).json(expense);

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});


// ======================
// GET ALL EXPENSES (User Specific)
// ======================
router.get("/", authMiddleware, async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user }).sort({ date: -1 });
    res.json(expenses);

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});


// ======================
// UPDATE EXPENSE
// ======================
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    if (expense.user.toString() !== req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const updatedExpense = await Expense.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json(updatedExpense);

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});


// ======================
// DELETE EXPENSE
// ======================
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    if (expense.user.toString() !== req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    await expense.deleteOne();

    res.json({ message: "Expense deleted" });

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

module.exports = router;
