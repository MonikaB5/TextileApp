const API = "/api/products";
const LOW_STOCK_THRESHOLD = 10;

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

function formatMoney(value) {
    return Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function stockBadge(qty) {
    if (qty <= 0) return '<span class="badge badge-out">Out of stock</span>';
    if (qty <= LOW_STOCK_THRESHOLD) return '<span class="badge badge-low">Low stock</span>';
    return '<span class="badge badge-ok">In stock</span>';
}

function setupSidebar() {
    const toggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    if (toggle && sidebar) {
        toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
    }
}

async function loadCategories() {
    try {
        const categories = await apiRequest(API + "/categories");
        window.__categories = categories;
        const options = document.getElementById("categoryOptions");
        if (options) {
            options.innerHTML = categories.map(c => '<option value="' + escapeHtml(c) + '"></option>').join("");
        }
        const select = document.getElementById("filterCategory");
        if (select) {
            const current = select.value;
            select.innerHTML = '<option value="">All categories</option>' +
                categories.map(c => '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>').join("");
            select.value = current;
        }
    } catch (err) {
        notify(err.message, "error");
    }
}

function validateProduct(product) {
    if (!product.name || !product.name.trim()) throw new Error("Name is required");
    if (!product.category || !product.category.trim()) throw new Error("Category is required");
    if (!isFinite(product.price) || product.price < 0) throw new Error("Price must be >= 0");
    if (!isFinite(product.quantity) || product.quantity < 0 || !Number.isInteger(Number(product.quantity))) {
        throw new Error("Quantity must be a non-negative integer");
    }
}

function renderCategoryChart(stats) {
    const chart = document.getElementById("categoryChart");
    const list = stats.categoryOverview || [];
    document.getElementById("categoryCount").textContent = list.length + " categories";
    if (list.length === 0) {
        chart.innerHTML = '<div class="empty">No categories yet</div>';
        return;
    }
    const max = Math.max.apply(null, list.map(c => c.count));
    chart.innerHTML = list.map(c =>
        '<div class="chart-row">' +
        '<span class="chart-label" title="' + escapeHtml(c.category) + '">' + escapeHtml(c.category) + '</span>' +
        '<div class="chart-track"><div class="chart-bar" style="width:' + Math.round((c.count / max) * 100) + '%"></div></div>' +
        '<span class="chart-count">' + c.count + '</span>' +
        '</div>'
    ).join("");
}

function renderLowStock(products) {
    const list = document.getElementById("lowStockList");
    if (!products || products.length === 0) {
        list.innerHTML = '<div class="empty">All products are well stocked</div>';
        return;
    }
    list.innerHTML = products.map(p =>
        '<div class="alert-item"><div><strong>' + escapeHtml(p.name) + '</strong>' +
        '<small>' + escapeHtml(p.category) + ' &middot; #' + p.id + '</small></div>' +
        '<span class="qty-pill">' + p.quantity + ' left</span></div>'
    ).join("");
}

async function loadDashboard() {
    setupSidebar();
    try {
        const [stats, products, lowStock] = await Promise.all([
            apiRequest(API + "/stats"),
            apiRequest(API + "?sort=id_desc"),
            apiRequest(API + "/low-stock")
        ]);
        document.getElementById("totalProducts").textContent = stats.totalProducts;
        document.getElementById("totalStock").textContent = stats.totalStock;
        document.getElementById("totalValue").textContent = formatMoney(stats.totalInventoryValue);
        document.getElementById("lowStockCount").textContent = stats.lowStockCount;

        renderCategoryChart(stats);
        renderLowStock(lowStock);

        const categoryBody = document.getElementById("categoryBody");
        if (stats.categoryOverview.length === 0) {
            categoryBody.innerHTML = '<tr><td colspan="4" class="empty">No products yet</td></tr>';
        } else {
            categoryBody.innerHTML = stats.categoryOverview.map(c =>
                '<tr><td class="name-cell">' + escapeHtml(c.category) + '</td><td>' + c.count +
                '</td><td>' + c.stock + '</td><td>' + formatMoney(c.value) + '</td></tr>'
            ).join("");
        }

        const recentBody = document.getElementById("recentBody");
        const recent = products.slice(0, 6);
        if (recent.length === 0) {
            recentBody.innerHTML = '<tr><td colspan="6" class="empty">No products yet</td></tr>';
        } else {
            recentBody.innerHTML = recent.map(p =>
                '<tr><td>' + p.id + '</td><td class="name-cell">' + escapeHtml(p.name) + '</td><td>' +
                escapeHtml(p.category) + '</td><td>' + formatMoney(p.price) + '</td><td>' + p.quantity +
                '</td><td>' + stockBadge(p.quantity) + '</td></tr>'
            ).join("");
        }
    } catch (err) {
        notify(err.message, "error");
    }
}

function buildFilterUrl() {
    const params = new URLSearchParams();
    const name = document.getElementById("searchName").value.trim();
    const category = document.getElementById("filterCategory").value.trim();
    const min = document.getElementById("minPrice").value.trim();
    const max = document.getElementById("maxPrice").value.trim();
    const sort = document.getElementById("sortBy").value;
    if (name) params.set("name", name);
    if (category) params.set("category", category);
    if (min) params.set("minPrice", min);
    if (max) params.set("maxPrice", max);
    if (sort) params.set("sort", sort);
    const query = params.toString();
    return API + (query ? "?" + query : "");
}

function renderProducts(products) {
    window.__products = products;
    const body = document.getElementById("productBody");
    document.getElementById("resultCount").textContent = products.length + " products";
    if (products.length === 0) {
        body.innerHTML = '<tr><td colspan="8" class="empty">No products found</td></tr>';
        return;
    }
    body.innerHTML = products.map(p =>
        '<tr>' +
        '<td><input type="checkbox" class="row-check" value="' + p.id + '"></td>' +
        '<td>' + p.id + '</td>' +
        '<td class="name-cell">' + escapeHtml(p.name) + '</td>' +
        '<td>' + escapeHtml(p.category) + '</td>' +
        '<td>' + formatMoney(p.price) + '</td>' +
        '<td>' + p.quantity + '</td>' +
        '<td>' + stockBadge(p.quantity) + '</td>' +
        '<td>' +
        '<button class="btn btn-edit btn-sm" data-edit="' + p.id + '">Edit</button> ' +
        '<button class="btn btn-danger btn-sm" data-delete="' + p.id + '">Delete</button>' +
        '</td></tr>'
    ).join("");

    body.querySelectorAll("[data-edit]").forEach(btn =>
        btn.addEventListener("click", () => openEditModal(Number(btn.dataset.edit))));
    body.querySelectorAll("[data-delete]").forEach(btn =>
        btn.addEventListener("click", () => deleteProduct(Number(btn.dataset.delete))));
    body.querySelectorAll(".row-check").forEach(cb =>
        cb.addEventListener("change", updateBulkButton));
    document.getElementById("selectAll").checked = false;
    updateBulkButton();
}

function selectedIds() {
    return Array.from(document.querySelectorAll(".row-check:checked")).map(cb => Number(cb.value));
}

function updateBulkButton() {
    const btn = document.getElementById("bulkDelete");
    if (btn) btn.disabled = selectedIds().length === 0;
}

async function loadProducts() {
    try {
        const products = await apiRequest(buildFilterUrl());
        renderProducts(products);
    } catch (err) {
        notify(err.message, "error");
    }
}

function openEditModal(id) {
    const product = (window.__products || []).find(p => p.id === id);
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
        await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
        notify(err.message, "error");
    }
}

async function deleteSelected() {
    const ids = selectedIds();
    if (ids.length === 0 || !confirm("Delete " + ids.length + " selected products?")) return;
    try {
        const result = await apiRequest(API + "/bulk", {
            method: "DELETE",
            body: JSON.stringify({ ids })
        });
        notify(result.deleted + " products deleted", "success");
        await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
        notify(err.message, "error");
    }
}

async function initProductsPage() {
    setupSidebar();
    window.__products = [];

    document.getElementById("applyFilters").addEventListener("click", loadProducts);
    ["searchName", "filterCategory", "minPrice", "maxPrice", "sortBy"].forEach(id => {
        document.getElementById(id).addEventListener("keydown", e => {
            if (e.key === "Enter") loadProducts();
        });
    });
    document.getElementById("sortBy").addEventListener("change", loadProducts);

    document.getElementById("clearFilters").addEventListener("click", () => {
        document.getElementById("searchName").value = "";
        document.getElementById("filterCategory").value = "";
        document.getElementById("minPrice").value = "";
        document.getElementById("maxPrice").value = "";
        document.getElementById("sortBy").value = "id_asc";
        loadProducts();
    });

    document.getElementById("selectAll").addEventListener("change", e => {
        document.querySelectorAll(".row-check").forEach(cb => { cb.checked = e.target.checked; });
        updateBulkButton();
    });
    document.getElementById("bulkDelete").addEventListener("click", deleteSelected);

    document.getElementById("cancelEdit").addEventListener("click", () =>
        document.getElementById("editModal").classList.remove("open"));

    document.getElementById("editForm").addEventListener("submit", async e => {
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
            await apiRequest(API + "/" + id, { method: "PUT", body: JSON.stringify(product) });
            document.getElementById("editModal").classList.remove("open");
            notify("Product updated successfully", "success");
            await Promise.all([loadProducts(), loadCategories()]);
        } catch (err) {
            notify(err.message, "error");
        }
    });

    await Promise.all([loadCategories(), loadProducts()]);
}

function updatePreview() {
    const name = document.getElementById("name").value.trim() || "Product name";
    const category = document.getElementById("category").value.trim() || "Category";
    const price = Number(document.getElementById("price").value) || 0;
    const qty = Number(document.getElementById("quantity").value) || 0;
    document.getElementById("previewName").textContent = name;
    document.getElementById("previewCategory").textContent = category;
    document.getElementById("previewPrice").textContent = formatMoney(price);
    document.getElementById("previewQuantity").textContent = qty;
    document.getElementById("previewValue").textContent = formatMoney(price * qty);
    const status = document.getElementById("previewStatus");
    if (qty <= 0) {
        status.textContent = "Out of stock";
        status.style.background = "#fee2e2";
        status.style.color = "#991b1b";
    } else if (qty <= LOW_STOCK_THRESHOLD) {
        status.textContent = "Low stock";
        status.style.background = "#fef3c7";
        status.style.color = "#92400e";
    } else {
        status.textContent = "In stock";
        status.style.background = "#d1fae5";
        status.style.color = "#065f46";
    }
}

async function initAddProductPage() {
    setupSidebar();
    await loadCategories();
    ["name", "category", "price", "quantity"].forEach(id =>
        document.getElementById(id).addEventListener("input", updatePreview));
    document.getElementById("addForm").addEventListener("submit", async e => {
        e.preventDefault();
        const product = {
            name: document.getElementById("name").value,
            category: document.getElementById("category").value,
            price: Number(document.getElementById("price").value),
            quantity: Number(document.getElementById("quantity").value)
        };
        try {
            validateProduct(product);
            await apiRequest(API, { method: "POST", body: JSON.stringify(product) });
            notify("Product added successfully", "success");
            e.target.reset();
            updatePreview();
            await loadCategories();
        } catch (err) {
            notify(err.message, "error");
        }
    });
}
