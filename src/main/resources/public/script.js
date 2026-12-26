const API = "/api/products";

async function apiRequest(url, options = {}) {
    const config = Object.assign({ headers: { "Content-Type": "application/json" } }, options);
    let response;
    try {
        response = await fetch(url, config);
    } catch (err) {
        throw new Error("Cannot connect to server");
    }
    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch (err) {
            data = { error: text };
        }
    }
    if (!response.ok) {
        throw new Error((data && data.error) || "Request failed (" + response.status + ")");
    }
    return data;
}

function notify(message, type) {
    const container = document.getElementById("notifications");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast " + (type === "error" ? "error" : "success");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function setupSidebar() {
    const toggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    if (toggle && sidebar) {
        toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
    }
}

function validateProduct(product) {
    if (!product.name || !product.name.trim()) throw new Error("Name is required");
    if (!product.category || !product.category.trim()) throw new Error("Category is required");
    if (isNaN(product.price) || product.price < 0) throw new Error("Price must be >= 0");
    if (isNaN(product.quantity) || product.quantity < 0 || !Number.isInteger(Number(product.quantity))) {
        throw new Error("Quantity must be a non-negative integer");
    }
}

async function loadDashboard() {
    setupSidebar();
    try {
        const [stats, products] = await Promise.all([
            apiRequest(API + "/stats"),
            apiRequest(API)
        ]);
        document.getElementById("totalProducts").textContent = stats.totalProducts;
        document.getElementById("totalStock").textContent = stats.totalStock;
        document.getElementById("totalCategories").textContent = stats.categoryOverview.length;

        const categoryBody = document.getElementById("categoryBody");
        if (stats.categoryOverview.length === 0) {
            categoryBody.innerHTML = '<tr><td colspan="3" class="empty">No categories yet</td></tr>';
        } else {
            categoryBody.innerHTML = stats.categoryOverview.map(c =>
                '<tr><td>' + escapeHtml(c.category) + '</td><td>' + c.count + '</td><td>' + c.stock + '</td></tr>'
            ).join("");
        }

        const recentBody = document.getElementById("recentBody");
        const recent = products.slice(-5).reverse();
        if (recent.length === 0) {
            recentBody.innerHTML = '<tr><td colspan="5" class="empty">No products yet</td></tr>';
        } else {
            recentBody.innerHTML = recent.map(p =>
                '<tr><td>' + p.id + '</td><td>' + escapeHtml(p.name) + '</td><td>' +
                escapeHtml(p.category) + '</td><td>' + p.price + '</td><td>' + p.quantity + '</td></tr>'
            ).join("");
        }
    } catch (err) {
        notify(err.message, "error");
    }
}

async function loadProducts() {
    try {
        const products = await apiRequest(API);
        renderProducts(products);
    } catch (err) {
        notify(err.message, "error");
    }
}

function renderProducts(products) {
    window.__products = products;
    const body = document.getElementById("productBody");
    if (products.length === 0) {
        body.innerHTML = '<tr><td colspan="6" class="empty">No products found</td></tr>';
        return;
    }
    body.innerHTML = products.map(p =>
        '<tr>' +
        '<td>' + p.id + '</td>' +
        '<td>' + escapeHtml(p.name) + '</td>' +
        '<td>' + escapeHtml(p.category) + '</td>' +
        '<td>' + p.price + '</td>' +
        '<td>' + p.quantity + '</td>' +
        '<td>' +
        '<button class="btn btn-edit" data-edit="' + p.id + '">Edit</button> ' +
        '<button class="btn btn-danger" data-delete="' + p.id + '">Delete</button>' +
        '</td></tr>'
    ).join("");

    body.querySelectorAll("[data-edit]").forEach(btn => {
        btn.addEventListener("click", () => openEditModal(Number(btn.dataset.edit)));
    });
    body.querySelectorAll("[data-delete]").forEach(btn => {
        btn.addEventListener("click", () => deleteProduct(Number(btn.dataset.delete)));
    });
}

function openEditModal(id) {
    const product = window.__products.find(p => p.id === id);
    if (!product) return;
    document.getElementById("editId").value = product.id;
    document.getElementById("editName").value = product.name;
    document.getElementById("editCategory").value = product.category;
    document.getElementById("editPrice").value = product.price;
    document.getElementById("editQuantity").value = product.quantity;
    document.getElementById("editModal").classList.add("open");
}

async function deleteProduct(id) {
    if (!confirm("Delete product #" + id + "?")) return;
    try {
        await apiRequest(API + "/" + id, { method: "DELETE" });
        notify("Product deleted successfully", "success");
        await loadProducts();
    } catch (err) {
        notify(err.message, "error");
    }
}

async function initProductsPage() {
    setupSidebar();
    window.__products = [];

    document.getElementById("applyFilters").addEventListener("click", async () => {
        const name = document.getElementById("searchName").value.trim();
        const category = document.getElementById("filterCategory").value.trim();
        const max = document.getElementById("filterMaxPrice").value.trim();
        try {
            let products;
            if (name) {
                products = await apiRequest(API + "/search?name=" + encodeURIComponent(name));
            } else if (category) {
                products = await apiRequest(API + "/filter?category=" + encodeURIComponent(category));
            } else if (max) {
                products = await apiRequest(API + "/price?max=" + encodeURIComponent(max));
            } else {
                products = await apiRequest(API);
            }
            renderProducts(products);
        } catch (err) {
            notify(err.message, "error");
        }
    });

    document.getElementById("clearFilters").addEventListener("click", () => {
        document.getElementById("searchName").value = "";
        document.getElementById("filterCategory").value = "";
        document.getElementById("filterMaxPrice").value = "";
        loadProducts();
    });

    document.getElementById("cancelEdit").addEventListener("click", () => {
        document.getElementById("editModal").classList.remove("open");
    });

    document.getElementById("editForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const product = {
            name: document.getElementById("editName").value.trim(),
            category: document.getElementById("editCategory").value.trim(),
            price: Number(document.getElementById("editPrice").value),
            quantity: Number(document.getElementById("editQuantity").value)
        };
        try {
            validateProduct(product);
            const id = document.getElementById("editId").value;
            await apiRequest(API + "/" + id, {
                method: "PUT",
                body: JSON.stringify(product)
            });
            document.getElementById("editModal").classList.remove("open");
            notify("Product updated successfully", "success");
            await loadProducts();
        } catch (err) {
            notify(err.message, "error");
        }
    });

    await loadProducts();
}

async function initAddProductPage() {
    setupSidebar();
    document.getElementById("addForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const product = {
            name: document.getElementById("name").value,
            category: document.getElementById("category").value,
            price: Number(document.getElementById("price").value),
            quantity: Number(document.getElementById("quantity").value)
        };
        try {
            validateProduct(product);
            await apiRequest(API, {
                method: "POST",
                body: JSON.stringify(product)
            });
            notify("Product added successfully", "success");
            e.target.reset();
        } catch (err) {
            notify(err.message, "error");
        }
    });
}
