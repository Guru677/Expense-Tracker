document.addEventListener("DOMContentLoaded", async function () {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "index.html"; 
        return;
    }

    // Fetch user profile
    try {
        const response = await fetch("http://localhost:5000/profile", {
            headers: { "Authorization": token }
        });

        const data = await response.json();
        console.log("Profile data:", data); 

        if (data.success) {
            document.getElementById("username").innerText = `Welcome, ${data.name}`;
        } else {
            localStorage.removeItem("token");
            window.location.href = "index.html";
        }
    } catch (error) {
        console.error("Error fetching profile:", error);
        localStorage.removeItem("token");
        window.location.href = "index.html";
    }

    
    function logout() {
        localStorage.removeItem("token");
        window.location.href = "index.html";
    }

    // Expense Management 
    const expenseForm = document.getElementById("expense-form");
    const expenseList = document.getElementById("expense-list");
    const totalAmount = document.getElementById("total-amount");
    const filterCategory = document.getElementById("filter-category");

    async function fetchExpenses() {
        const response = await fetch("http://localhost:5000/expenses", {
            headers: { "Authorization": token }
        });
        const data = await response.json();
        console.log("Fetched Expenses:", data);
        displayExpenses(data);
        updateTotalAmount(data);
    }

    // Submit Expense
    expenseForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const expense = {
            category: document.getElementById("expense-category").value,
            amount: parseFloat(document.getElementById("expense-amount").value),
            date: document.getElementById("expense-date").value,
        };

        console.log("Submitting Expense:", expense); 

        const response = await fetch("http://localhost:5000/expenses", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": token,
            },
            body: JSON.stringify(expense),
        });

        const data = await response.json();
        console.log("Response from server:", data); 

        if (response.ok) {
            fetchExpenses(); 
            expenseForm.reset();
        } else {
            alert("Error adding expense: " + data.message);
        }
    });

    // Display Expenses
    function displayExpenses(expenses) {
        expenseList.innerHTML = "";
        expenses.forEach(expense => {
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${expense.category}</td>
                <td>₹${expense.amount.toFixed(2)}</td>
                <td>${new Date(expense.date).toLocaleDateString()}</td>
                <td>
                    <button class="delete-btn" data-id="${expense._id}">Delete</button>
                </td>
            `;

            expenseList.appendChild(row);
        });

        document.querySelectorAll(".delete-btn").forEach(button => {
            button.addEventListener("click", async (e) => {
                const id = e.target.dataset.id;
                console.log("Deleting Expense ID:", id); 
                await fetch(`http://localhost:5000/expenses/${id}`, { 
                    method: "DELETE",
                    headers: { "Authorization": token } 
                });
                fetchExpenses();
            });
        });
    }

    function updateTotalAmount(expenses) {
        const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
        totalAmount.textContent = total.toFixed(2);
    }

    fetchExpenses(); 

    document.querySelector(".profile button").addEventListener("click", logout);
});
// fetchExpenses
async function fetchExpenses() {
    const token = localStorage.getItem("token"); 
    if (!token) {
        window.location.href = "index.html"; 
        return;
    }

    const response = await fetch("http://localhost:5000/expenses", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": token 
        }
    });

    const data = await response.json();

    if (data.success === false) {
        alert("Session expired. Please log in again.");
        localStorage.removeItem("token");
        window.location.href = "index.html"; 
    } else {
        displayExpenses(data);
        updateTotalAmount(data);
    }
}
