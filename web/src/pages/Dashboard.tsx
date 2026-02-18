import { useEffect, useState, useContext } from "react";
import API from "../api";
import { textToNumber } from "../utils/textToNumber";
import type { Expense } from "../types/Expense";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { ThemeContext } from "../context/ThemeContext";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";


const Dashboard = () => {
  const authContext = useContext(AuthContext);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState<string>("Food");
  const [note, setNote] = useState<string>("");
  const themeContext = useContext(ThemeContext);


const navigate = useNavigate();

const handleLogout = () => {
  authContext?.logout();
  navigate("/");
};



  const fetchExpenses = async () => {
    try {
      const res = await API.get("/expenses");
      setExpenses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const [editingId, setEditingId] = useState<string | null>(null);


  useEffect(() => {
    fetchExpenses();
  }, []);

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  try {
    if (editingId) {
      await API.put(`/expenses/${editingId}`, {
        amount,
        category,
        note,
      });
    } else {
      await API.post("/expenses", {
        amount,
        category,
        note,
      });
    }

    setAmount(0);
    setCategory("Food");
    setNote("");
    setEditingId(null);

    fetchExpenses();

  } catch (err) {
    console.error(err);
  }
};

  const handleDelete = async (id: string) => {
  try {
    await API.delete(`/expenses/${id}`);
    fetchExpenses();
  } catch (err) {
    console.error(err);
  }
};
const handleEdit = (expense: Expense) => {
  setAmount(expense.amount);
  setCategory(expense.category);
  setNote(expense.note || "");
  setEditingId(expense._id);
};





  const totalExpense = expenses.reduce(
    (sum, exp) => sum + exp.amount,
    0
  );

// Calculate category totals
const categoryTotals = expenses.reduce<Record<string, number>>(
  (acc, expense) => {
    if (!acc[expense.category]) {
      acc[expense.category] = 0;
    }
    acc[expense.category] += expense.amount;
    return acc;
  },
  {}
);

const chartData = Object.entries(categoryTotals).map(
  ([category, total]) => ({
    name: category,
    value: total,
  })
);

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

// Get current month
const now = new Date();
const currentMonth = now.getMonth();
const currentYear = now.getFullYear();

// Filter expenses for current month
const monthlyExpenses = expenses.filter((expense) => {
  const date = new Date(expense.date);
  return (
    date.getMonth() === currentMonth &&
    date.getFullYear() === currentYear
  );
});

// Group by date
const dailyTotals: Record<string, number> = {};

monthlyExpenses.forEach((expense) => {
  const date = new Date(expense.date).toLocaleDateString("en-IN");
  if (!dailyTotals[date]) {
    dailyTotals[date] = 0;
  }
  dailyTotals[date] += expense.amount;
});

// Convert to chart format
const trendData = Object.entries(dailyTotals).map(
  ([date, total]) => ({
    date,
    total,
  })
);

let topCategory = "";
let topCategoryAmount = 0;

Object.entries(categoryTotals).forEach(([category, total]) => {
  if (total > topCategoryAmount) {
    topCategory = category;
    topCategoryAmount = total;
  }
});

const categoryPercentage =
  totalExpense > 0
    ? Math.round((topCategoryAmount / totalExpense) * 100)
    : 0;

let highestDay = "";
let highestDayAmount = 0;

Object.entries(dailyTotals).forEach(([date, total]) => {
  if (total > highestDayAmount) {
    highestDay = date;
    highestDayAmount = total;
  }
});

const averageDaily =
  trendData.length > 0
    ? Math.round(
        trendData.reduce((sum, d) => sum + d.total, 0) /
          trendData.length
      )
    : 0;

const [monthlyBudget, setMonthlyBudget] = useState<number>(() => {
  const saved = localStorage.getItem("monthlyBudget");
  return saved ? Number(saved) : 0;
});

const handleBudgetChange = (value: number) => {
  setMonthlyBudget(value);
  localStorage.setItem("monthlyBudget", value.toString());
};

const remainingBudget = monthlyBudget - totalExpense;

const budgetUsedPercentage =
  monthlyBudget > 0
    ? Math.round((totalExpense / monthlyBudget) * 100)
    : 0;

const [chartType, setChartType] = useState<"daily" | "weekly" | "monthly" | "category">("daily");
// Monthly totals for current year
const monthlyTotals: Record<string, number> = {};

expenses.forEach((expense) => {
  const date = new Date(expense.date);
  const year = date.getFullYear();
  const currentYear = new Date().getFullYear();

  if (year === currentYear) {
    const month = date.toLocaleString("default", { month: "short" });

    if (!monthlyTotals[month]) {
      monthlyTotals[month] = 0;
    }

    monthlyTotals[month] += expense.amount;
  }
});

const monthlyTrendData = Object.entries(monthlyTotals).map(
  ([month, total]) => ({
    date: month,
    total,
  })
);

// Weekly Trend (Last 7 Days)

const today = new Date();
const weeklyTotals: Record<string, number> = {};

// Initialize last 7 days with 0
for (let i = 6; i >= 0; i--) {
  const date = new Date();
  date.setDate(today.getDate() - i);

  const formatted = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

  weeklyTotals[formatted] = 0;
}

// Fill actual expenses
expenses.forEach((expense) => {
  const expenseDate = new Date(expense.date);
  const diffTime = today.getTime() - expenseDate.getTime();
  const diffDays = diffTime / (1000 * 3600 * 24);

  if (diffDays <= 6 && diffDays >= 0) {
    const formatted = expenseDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });

    if (weeklyTotals[formatted] !== undefined) {
      weeklyTotals[formatted] += expense.amount;
    }
  }
});

const weeklyTrendData = Object.entries(weeklyTotals).map(
  ([date, total]) => ({
    date,
    total,
  })
);

const [isListening, setIsListening] = useState(false);
const [voiceText, setVoiceText] = useState("");

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN"; // Set to Indian English for better recognition of 'rupees', 'lakh', etc.
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    setVoiceText(""); // Clear previous text

    recognition.onstart = () => {
      console.log("Mic started");
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      console.log("Transcript:", transcript);
      setVoiceText(transcript);
      parseVoiceInput(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech error:", event.error);
      setIsListening(false);
      
      if (event.error === 'no-speech') {
        alert("No speech detected. Please try again.");
      } else if (event.error === 'not-allowed') {
        alert("Microphone access denied. Please allow microphone access.");
      } else {
        alert("Voice recognition error: " + event.error);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (err) {
      console.error("Recognition start error:", err);
      setIsListening(false);
    }
  };


  const parseVoiceInput = (text: string) => {
    // Extract amount
    let detectedAmount = 0;
    
    // First try finding direct digits
    const amountMatch = text.match(/(\d+)/);
    if (amountMatch) {
      detectedAmount = Number(amountMatch[0]);
    } else {
      // If no digits, try converting words to numbers (e.g. "three hundred")
      const parsedNum = textToNumber(text);
      if (parsedNum) {
        detectedAmount = parsedNum;
      }
    }

    // Detect category
    let detectedCategory = "Other";

    const lowerText = text.toLowerCase();

    if (lowerText.includes("food") || lowerText.includes("restaurant") || lowerText.includes("biryani") || lowerText.includes("samosa") || lowerText.includes("lunch") || lowerText.includes("dinner") || lowerText.includes("breakfast")) {
      detectedCategory = "Food";
    } else if (lowerText.includes("bus") || lowerText.includes("uber") || lowerText.includes("auto") || lowerText.includes("taxi") || lowerText.includes("train") || lowerText.includes("flight")) {
      detectedCategory = "Transport";
    } else if (lowerText.includes("shirt") || lowerText.includes("shopping") || lowerText.includes("clothes") || lowerText.includes("shoes") || lowerText.includes("grocery")) {
      detectedCategory = "Shopping";
    } else if (lowerText.includes("electricity") || lowerText.includes("bill") || lowerText.includes("recharge") || lowerText.includes("rent") || lowerText.includes("internet")) {
      detectedCategory = "Bills";
    }

    // Set values
    if (detectedAmount > 0) {
      setAmount(detectedAmount);
      setCategory(detectedCategory);
      
      // Clean up note: remove the numbers and common filler words
      let cleanNote = text.replace(new RegExp(`${detectedAmount}`, 'g'), ""); // Remove digits if present
      
      // Remove common filler words
      const fillers = ["i", "paid", "spent", "on", "for", "rupees", "rs", "bucks", "amount", "of", "was", "is", "my", "a", "an", "the"];
      
      // Also remove number words if possible (simple check)
      const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "hundred", "thousand", "lakh"];
      
      cleanNote = cleanNote.split(' ')
        .filter(word => {
          const lower = word.toLowerCase().replace(/[^\w\s]/g, ''); // Remove punctuation
          return !fillers.includes(lower) && !numberWords.includes(lower) &&  !/\d/.test(word);
        })
        .join(' ')
        .trim();
        
      // Capitalize first letter
      if (cleanNote.length > 0) {
        cleanNote = cleanNote.charAt(0).toUpperCase() + cleanNote.slice(1);
      }

      setNote(cleanNote); 
    } else {
      alert(`Could not detect an amount in: "${text}". Please say something like "Paid 500 for food"`);
    }
  };


return (
  <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 transition-colors">
    
    {/* Header Bar */}
    <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Expense Tracker
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Manage your finances efficiently
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={themeContext?.toggleTheme}
              className="bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all text-sm font-medium"
            >
              {themeContext?.dark ? "☀️ Light" : "🌙 Dark"}
            </button>

            <button
              onClick={handleLogout}
              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-all text-sm font-medium shadow-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* Main Content */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      
      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        
        {/* Total Expenses Card */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Expenses</p>
              <p className="text-3xl font-bold mt-2">₹{totalExpense.toLocaleString()}</p>
            </div>
            <div className="bg-blue-400 bg-opacity-30 rounded-full p-3">
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        {/* Monthly Budget Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Monthly Budget</p>
          <input
            type="number"
            placeholder="Set budget"
            value={monthlyBudget || ''}
            onChange={(e) => handleBudgetChange(Number(e.target.value))}
            className="w-full mt-2 text-2xl font-bold bg-transparent border-b-2 border-gray-200 dark:border-gray-600 focus:border-blue-500 outline-none transition-colors dark:text-white"
          />
          {monthlyBudget > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                <span>{budgetUsedPercentage}% used</span>
                <span>₹{remainingBudget.toLocaleString()} left</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${
                    budgetUsedPercentage >= 100 ? 'bg-red-500' : 
                    budgetUsedPercentage >= 80 ? 'bg-yellow-500' : 
                    'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(budgetUsedPercentage, 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top Category Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Top Category</p>
          {topCategory ? (
            <>
              <p className="text-2xl font-bold mt-2 text-gray-900 dark:text-white">{topCategory}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                ₹{topCategoryAmount.toLocaleString()} ({categoryPercentage}%)
              </p>
            </>
          ) : (
            <p className="text-2xl font-bold mt-2 text-gray-400">No data</p>
          )}
        </div>

        {/* Average Daily Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Avg Daily</p>
          <p className="text-2xl font-bold mt-2 text-gray-900 dark:text-white">
            ₹{averageDaily.toLocaleString()}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">This month</p>
        </div>
      </div>

      {/* Budget Warnings */}
      {monthlyBudget > 0 && budgetUsedPercentage >= 80 && (
        <div className={`mb-6 rounded-xl p-4 ${
          budgetUsedPercentage >= 100 
            ? 'bg-red-50 dark:bg-red-900 dark:bg-opacity-20 border border-red-200 dark:border-red-800' 
            : 'bg-yellow-50 dark:bg-yellow-900 dark:bg-opacity-20 border border-yellow-200 dark:border-yellow-800'
        }`}>
          <div className="flex items-start gap-3">
            <span className="text-2xl">{budgetUsedPercentage >= 100 ? '🚨' : '⚠️'}</span>
            <div>
              <p className={`font-semibold ${
                budgetUsedPercentage >= 100 ? 'text-red-800 dark:text-red-200' : 'text-yellow-800 dark:text-yellow-200'
              }`}>
                {budgetUsedPercentage >= 100 ? 'Budget Exceeded!' : 'Budget Warning'}
              </p>
              <p className={`text-sm mt-1 ${
                budgetUsedPercentage >= 100 ? 'text-red-700 dark:text-red-300' : 'text-yellow-700 dark:text-yellow-300'
              }`}>
                {budgetUsedPercentage >= 100 
                  ? `You've exceeded your monthly budget by ₹${Math.abs(remainingBudget).toLocaleString()}`
                  : `You've used ${budgetUsedPercentage}% of your monthly budget`
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Smart Insights */}
      {totalExpense > 0 && (
        <div className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl shadow-lg p-6 mb-6 sm:mb-8">
          <h3 className="text-lg sm:text-xl font-bold mb-4 flex items-center gap-2">
            <span>💡</span> Smart Insights
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-white bg-opacity-10 rounded-lg p-4">
              <p className="text-purple-100 text-xs font-medium mb-1">Most Spending</p>
              <p className="text-lg font-semibold">{topCategory}</p>
              <p className="text-sm text-purple-100 mt-1">{categoryPercentage}% of total</p>
            </div>
            <div className="bg-white bg-opacity-10 rounded-lg p-4">
              <p className="text-purple-100 text-xs font-medium mb-1">Highest Day</p>
              <p className="text-lg font-semibold">{highestDay}</p>
              <p className="text-sm text-purple-100 mt-1">₹{highestDayAmount.toLocaleString()}</p>
            </div>
            <div className="bg-white bg-opacity-10 rounded-lg p-4">
              <p className="text-purple-100 text-xs font-medium mb-1">Daily Average</p>
              <p className="text-lg font-semibold">₹{averageDaily.toLocaleString()}</p>
              <p className="text-sm text-purple-100 mt-1">This month</p>
            </div>
          </div>
        </div>
      )}

      {/* Add Expense Form */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-6 sm:mb-8">
        <h3 className="text-lg sm:text-xl font-bold mb-4 text-gray-900 dark:text-white">
          {editingId ? '✏️ Edit Expense' : '➕ Add New Expense'}
        </h3>

        {/* Voice Input Button */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={startListening}
            className={`px-4 py-2 rounded-lg text-white font-medium transition-all shadow-sm ${
              isListening
                ? "bg-red-500 animate-pulse"
                : "bg-purple-600 hover:bg-purple-700"
            }`}
          >
            {isListening ? "🎙 Listening..." : "🎤 Speak Expense"}
          </button>

          {voiceText && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Heard: "{voiceText}"
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Amount
            </label>
            <input
              type="number"
              placeholder="0"
              value={amount || ''}
              onChange={(e) => setAmount(Number(e.target.value))}
              required
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option>Food</option>
              <option>Transport</option>
              <option>Shopping</option>
              <option>Bills</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Note
            </label>
            <input
              type="text"
              placeholder="Optional note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-blue-600 text-white rounded-lg px-4 py-2.5 hover:bg-blue-700 transition-all font-medium shadow-sm"
            >
              {editingId ? 'Update Expense' : 'Add Expense'}
            </button>
          </div>
        </form>

        {editingId && (
          <button
            onClick={() => {
              setEditingId(null);
              setAmount(0);
              setCategory("Food");
              setNote("");
            }}
            className="mt-3 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            Cancel editing
          </button>
        )}
      </div>


      {/* Charts Section */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6 sm:mb-8">
        
        {/* Spending Analytics */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-3">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
              Spending Analytics
            </h3>

            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as "daily" | "weekly" | "monthly" | "category")}
              className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="category">By Category</option>
            </select>
          </div>

          {chartType !== "category" ? (
            <div className="w-full h-64 sm:h-80">
              <ResponsiveContainer>
                <LineChart
                  data={
                    chartType === "daily"
                      ? trendData
                      : chartType === "weekly"
                      ? weeklyTrendData
                      : monthlyTrendData
                  }
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: themeContext?.dark ? '#1f2937' : '#fff',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px'
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="w-full h-64 sm:h-80">
              {chartData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400">
                  No data available
                </div>
              ) : (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }: { name: string; percent?: number }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                    >
                      {chartData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h3 className="text-lg sm:text-xl font-bold mb-6 text-gray-900 dark:text-white">
            Category Breakdown
          </h3>

          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-64 sm:h-80 text-gray-400">
              No expenses yet
            </div>
          ) : (
            <div className="space-y-4">
              {chartData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-4">
                  <div 
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium text-gray-900 dark:text-white">{item.name}</span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        ₹{item.value.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full transition-all"
                        style={{ 
                          width: `${(item.value / totalExpense) * 100}%`,
                          backgroundColor: COLORS[index % COLORS.length]
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 flex-shrink-0">
                    {((item.value / totalExpense) * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Expenses */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <h3 className="text-lg sm:text-xl font-bold mb-6 text-gray-900 dark:text-white">
          Recent Expenses
        </h3>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : expenses.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="text-lg font-medium">No expenses yet</p>
            <p className="text-sm mt-1">Add your first expense above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.slice(0, 10).map((expense) => (
              <div
                key={expense._id}
                className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      ₹{expense.amount.toLocaleString()}
                    </p>
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-medium rounded">
                      {expense.category}
                    </span>
                  </div>
                  {expense.note && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      {expense.note}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    {new Date(expense.date).toLocaleDateString('en-IN', { 
                      day: 'numeric', 
                      month: 'short', 
                      year: 'numeric' 
                    })}
                  </p>
                </div>

                <div className="flex gap-2 sm:gap-3">
                  <button
                    onClick={() => handleEdit(expense)}
                    className="px-4 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg transition-colors font-medium text-sm"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(expense._id)}
                    className="px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg transition-colors font-medium text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            
            {expenses.length > 10 && (
              <p className="text-center text-sm text-gray-500 dark:text-gray-400 pt-2">
                Showing 10 of {expenses.length} expenses
              </p>
            )}
          </div>
        )}
      </div>

    </div>
  </div>
);


};

export default Dashboard;