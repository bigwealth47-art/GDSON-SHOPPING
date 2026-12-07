// ==================================
// ADMIN DASHBOARD FUNCTIONS
// ==================================

let adminProducts = [];

// DISPLAY PRODUCTS
function renderAdminProducts(products) {
    const productList = document.getElementById("admin-product-list");

    if (!productList) return;

    productList.innerHTML = "";

    if (products.length === 0) {
        productList.textContent = "No products found.";
        return;
    }

    products.forEach(function(product, productIndex) {
        const productItem = document.createElement("div");
        productItem.classList.add("admin-product-item");
        const productImages = document.createElement("div");
        productImages.classList.add("admin-product-images");

        const images = product.images ||
            (product.image ? [product.image] : []);

        images.forEach(function(imagePath) {
            const productImage = document.createElement("img");

            productImage.src = imagePath;
            productImage.alt = product.name;
            productImage.classList.add("admin-product-image");
            productImage.loading = "lazy";

            productImages.appendChild(productImage);
        });

        if (images.length) productItem.appendChild(productImages);

        const productName = document.createElement("h3");
        productName.textContent = product.name;

        const productPrice = document.createElement("p");
        productPrice.textContent =
            "Price: ₦" + Number(product.price).toLocaleString();

        const productCategory = document.createElement("p");
        productCategory.textContent = "Category: " + product.category;

        productItem.appendChild(productName);
        productItem.appendChild(productPrice);
        productItem.appendChild(productCategory);

        if (product.description) {
            const productDescription = document.createElement("p");
            productDescription.classList.add("admin-product-description");
            productDescription.textContent = product.description;

            if (product.description.length > 160) {
                productItem.classList.add("admin-product-item--long-description");
            }

            productItem.appendChild(productDescription);
        }

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete Product";
        deleteButton.classList.add("delete-product-btn");
        deleteButton.setAttribute("aria-label", "Delete " + product.name);
        deleteButton.addEventListener("click", function() {
            if (!window.confirm("Are you sure you want to delete " + product.name + "?")) {
                return;
            }

            adminProducts.splice(productIndex, 1);
            localStorage.setItem("gdsonProducts", JSON.stringify(adminProducts));

            const totalProducts = document.getElementById("total-products");
            if (totalProducts) totalProducts.textContent = adminProducts.length;

            renderAdminProducts(adminProducts);
        });

        productItem.appendChild(deleteButton);

        productList.appendChild(productItem);
    });
}

// DISPLAY CUSTOMER ORDERS
function renderAdminOrders() {
    const orderList = document.getElementById("admin-order-list");
    const totalOrders = document.getElementById("total-orders");

    if (!orderList) return;

    let orders = [];

    try {
        orders = JSON.parse(localStorage.getItem("gdsonOrders")) || [];
        if (!Array.isArray(orders)) orders = [];
    } catch (error) {
        orders = [];
    }

    if (totalOrders) {
        totalOrders.textContent = orders.length;
    }

    orderList.replaceChildren();

    if (orders.length === 0) {
        orderList.textContent = "No orders available yet.";
        return;
    }

    orders.forEach(function(order) {
        const orderCard = document.createElement("article");
        orderCard.className = "admin-order-item";

        const heading = document.createElement("h3");
        heading.textContent = "Order " + (order.orderID || "Unknown");
        orderCard.appendChild(heading);

        const customer = document.createElement("p");
        customer.textContent = "Customer: " +
            (order.customerName || order.customer || "Information unavailable");
        orderCard.appendChild(customer);

        const email = document.createElement("p");
        email.textContent = "Email: " +
            (order.customerEmail || "Information unavailable");
        orderCard.appendChild(email);

        const metadata = document.createElement("p");
        metadata.textContent = (order.date || "Date unavailable") +
            " · " + (order.paymentMethod || "Payment method unavailable");
        orderCard.appendChild(metadata);

        const items = document.createElement("ul");

        (Array.isArray(order.items) ? order.items : []).forEach(function(item) {
            const row = document.createElement("li");

            row.textContent = (item.quantity || 0) + " × " +
                (item.name || "Product") +
                " — ₦" + Number(item.subtotal || 0).toLocaleString();

            items.appendChild(row);
        });

        orderCard.appendChild(items);

        const total = document.createElement("p");
        total.textContent = "Total: ₦" +
            Number(order.total || 0).toLocaleString();
        orderCard.appendChild(total);

        // ORDER DELIVERY STATUS
        const statusLabel = document.createElement("label");
        statusLabel.textContent = "Delivery Status: ";

        const statusSelect = document.createElement("select");
        statusSelect.className = "order-status-select";

        const pendingOption = document.createElement("option");
        pendingOption.value = "Pending";
        pendingOption.textContent = "Pending";

        const deliveredOption = document.createElement("option");
        deliveredOption.value = "Delivered";
        deliveredOption.textContent = "Delivered";

        statusSelect.append(pendingOption, deliveredOption);

        statusSelect.value =
            order.status === "Delivered" ? "Delivered" : "Pending";

        statusSelect.addEventListener("change", function() {
            let savedOrders = JSON.parse(
                localStorage.getItem("gdsonOrders")
            ) || [];

            const updatedOrders = savedOrders.map(function(savedOrder) {
                if (savedOrder.orderID === order.orderID) {
                    savedOrder.status = statusSelect.value;
                }

                return savedOrder;
            });

            localStorage.setItem(
                "gdsonOrders",
                JSON.stringify(updatedOrders)
            );

            renderAdminOrders();
        });

        statusLabel.appendChild(statusSelect);
        orderCard.appendChild(statusLabel);

        orderList.appendChild(orderCard);
    });
}
function updateCustomerAndSalesStats() {
    let orders = [];

    try {
        orders = JSON.parse(localStorage.getItem("gdsonOrders")) || [];
        if (!Array.isArray(orders)) orders = [];
    } catch (error) {
        orders = [];
    }

    // COUNT UNIQUE CUSTOMERS
    const customerEmails = new Set();

    orders.forEach(function(order) {
        if (order.customerEmail) {
            customerEmails.add(order.customerEmail.trim().toLowerCase());
        }
    });

    const totalCustomers = document.getElementById("total-customers");

    if (totalCustomers) {
        totalCustomers.textContent = customerEmails.size;
    }

    // CALCULATE TOTAL SALES
    const totalSales = document.getElementById("total-sales");

    const sales = orders.reduce(function(sum, order) {
        return sum + (Number(order.total) || 0);
    }, 0);

    if (totalSales) {
        totalSales.textContent = "₦" + sales.toLocaleString();
    }
}

// ==================================
// COMPRESS SELECTED IMAGES
// ==================================

function compressProductImage(file) {
    return new Promise(function(resolve, reject) {

        const reader = new FileReader();

        reader.onload = function(event) {
            const image = new Image();

            image.onload = function() {
                const canvas = document.createElement("canvas");

                const maxSize = 900;

                let width = image.width;
                let height = image.height;

                if (width > height && width > maxSize) {
                    height = height * (maxSize / width);
                    width = maxSize;
                } else if (height > maxSize) {
                    width = width * (maxSize / height);
                    height = maxSize;
                }

                canvas.width = width;
                canvas.height = height;

                const context = canvas.getContext("2d");

                context.fillStyle = "#ffffff";
                context.fillRect(0, 0, width, height);

                context.drawImage(image, 0, 0, width, height);

                resolve(canvas.toDataURL("image/jpeg", 0.7));
            };

            image.onerror = function() {
                reject(new Error("Unable to load an image."));
            };

            image.src = event.target.result;
        };

        reader.onerror = function() {
            reject(new Error("Unable to read the selected file."));
        };

        reader.readAsDataURL(file);
    });
}


// ==================================
// LOAD ADMIN DASHBOARD
// ==================================

document.addEventListener("DOMContentLoaded", function() {

    const adminThemeToggle = document.getElementById("admin-theme-toggle");

    function updateAdminThemeButton() {
        if (!adminThemeToggle) return;
        const isDark = document.documentElement.dataset.theme === "dark";
        const action = isDark ? "light" : "dark";
        adminThemeToggle.textContent = "Use " + action.charAt(0).toUpperCase() + action.slice(1) + " Mode";
        adminThemeToggle.setAttribute("aria-label", "Switch to " + action + " mode");
        adminThemeToggle.setAttribute("aria-pressed", String(isDark));
    }

    if (adminThemeToggle) {
        updateAdminThemeButton();
        adminThemeToggle.addEventListener("click", function() {
            const nextTheme = document.documentElement.dataset.theme === "dark"
                ? "light"
                : "dark";
            document.documentElement.dataset.theme = nextTheme;
            try {
                localStorage.setItem("gdson-theme", nextTheme);
            } catch (error) {
                // Keep the theme for this page if local storage is unavailable.
            }
            updateAdminThemeButton();
        });
    }

    const orderList = document.getElementById("admin-order-list");
    const orderViewToggle = document.getElementById("order-view-toggle");
    const orderViewStorageKey = "gdson-admin-order-view";

    function setOrderView(view, shouldSave) {
        if (!orderList) return;
        const selectedView = view === "list" ? "list" : "grid";
        const isGrid = selectedView === "grid";

        orderList.classList.toggle("orders-grid", isGrid);
        orderList.classList.toggle("orders-list", !isGrid);

        if (orderViewToggle) {
            orderViewToggle.textContent = isGrid ? "List View" : "Grid View";
            orderViewToggle.setAttribute(
                "aria-label",
                "Switch orders to " + (isGrid ? "list" : "grid") + " view"
            );
            orderViewToggle.setAttribute("aria-pressed", String(!isGrid));
        }

        if (shouldSave) {
            try {
                localStorage.setItem(orderViewStorageKey, selectedView);
            } catch (error) {
                // Keep the selected layout for this page if storage is unavailable.
            }
        }
    }

    let savedOrderView = "grid";
    try {
        savedOrderView = localStorage.getItem(orderViewStorageKey) || "grid";
    } catch (error) {
        savedOrderView = "grid";
    }
    setOrderView(savedOrderView, false);

    if (orderViewToggle && orderList) {
        orderViewToggle.addEventListener("click", function() {
            const nextView = orderList.classList.contains("orders-grid")
                ? "list"
                : "grid";
            setOrderView(nextView, true);
        });
    }

    const backToTopButton = document.getElementById("back-to-top");

    function updateBackToTopVisibility() {
        if (backToTopButton) {
            backToTopButton.hidden = window.scrollY < 300;
        }
    }

    if (backToTopButton) {
        window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
        updateBackToTopVisibility();
        backToTopButton.addEventListener("click", function() {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    window.addEventListener("storage", function(event) {
        if (event.key === "gdsonOrders") renderAdminOrders();
    });

    adminProducts = JSON.parse(localStorage.getItem("gdsonProducts")) || [];

    const totalProducts = document.getElementById("total-products");

    if (totalProducts) {
        totalProducts.textContent = adminProducts.length;
    }

    renderAdminProducts(adminProducts);
    renderAdminOrders();
    updateCustomerAndSalesStats();


    // ==================================
    // OPEN AND CLOSE ADD PRODUCT FORM
    // ==================================

    const addProductButton = document.getElementById("add-product-btn");
    const addProductForm = document.getElementById("add-product-form");

    if (addProductButton && addProductForm) {

        addProductButton.addEventListener("click", function() {

            if (addProductForm.style.display === "none") {
                addProductForm.style.display = "block";
                addProductButton.textContent = "Close Form";
            } else {
                addProductForm.style.display = "none";
                addProductButton.textContent = "Add Product";
            }

        });
    }


    // ==================================
    // IMAGE PREVIEWS
    // ==================================

    for (let i = 1; i <= 4; i++) {

        const imageInput = document.getElementById("new-product-image-" + i);
        const imagePreview = document.getElementById("preview-image-" + i);

        if (imageInput && imagePreview) {

            imageInput.addEventListener("change", function() {

                const file = this.files[0];

                if (file) {
                    imagePreview.src = URL.createObjectURL(file);
                    imagePreview.style.display = "block";
                } else {
                    imagePreview.src = "";
                    imagePreview.style.display = "none";
                }

            });
        }
    }


    // ==================================
    // SAVE NEW PRODUCT
    // ==================================

    const productForm = document.getElementById("product-form");

    if (productForm) {

        productForm.addEventListener("submit", async function(event) {

            event.preventDefault();

            const name = document.getElementById("new-product-name").value.trim();

            const price = Number(
                document.getElementById("new-product-price").value
            );

            const category = document.getElementById("new-product-category").value;

            const description = document.getElementById("new-product-description").value.trim();

            const imageFiles = [
                document.getElementById("new-product-image-1").files[0],
                document.getElementById("new-product-image-2").files[0],
                document.getElementById("new-product-image-3").files[0],
                document.getElementById("new-product-image-4").files[0]
            ];

            const selectedImages = imageFiles.filter(Boolean);

            if (
                !name ||
                !Number.isFinite(price) ||
                price <= 0 ||
                !category ||
                !description ||
                !imageFiles[0] ||
                !imageFiles[1] ||
                !imageFiles[2]
            ) {
                alert("Please complete all required details and select at least 3 images.");
                return;
            }

            try {

                const saveButton = productForm.querySelector('[type="submit"]');

                if (saveButton) {
                    saveButton.disabled = true;
                    saveButton.textContent = "Saving Product...";
                }

                // Convert selected files into compressed images
                const images = await Promise.all(
                    selectedImages.map(function(file) {
                        return compressProductImage(file);
                    })
                );

                const newProduct = {
                    name: name,
                    price: price,
                    category: category,
                    image: images[0],
                    images: images,
                    rating: 0,
                    description: description,
                    source: "admin"
                };

                adminProducts.push(newProduct);

                localStorage.setItem(
                    "gdsonProducts",
                    JSON.stringify(adminProducts)
                );

                if (totalProducts) {
                    totalProducts.textContent = adminProducts.length;
                }

                renderAdminProducts(adminProducts);

                productForm.reset();

                // Clear image previews
                for (let i = 1; i <= 4; i++) {
                    const preview = document.getElementById("preview-image-" + i);

                    if (preview) {
                        preview.src = "";
                        preview.style.display = "none";
                    }
                }

                alert("Product added successfully!");

            } catch (error) {

                console.error("Product saving error:", error);

                alert("Unable to save product. Try using smaller images or fewer images.");

            } finally {

                const saveButton = productForm.querySelector('[type="submit"]');

                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = "Save Product";
                }

            }

        });
    }

});
