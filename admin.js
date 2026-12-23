// ==================================
// ADMIN DASHBOARD FUNCTIONS
// ==================================

document.addEventListener("click", function(event) {
    const toggle = event.target.closest(".admin-password-toggle");
    if (!toggle) return;

    const password = document.getElementById(toggle.getAttribute("aria-controls"));
    if (!password) return;

    const showing = password.type === "password";
    password.type = showing ? "text" : "password";
    toggle.setAttribute("aria-label", showing ? "Hide password" : "Show password");
    toggle.setAttribute("aria-pressed", String(showing));
    toggle.classList.toggle("is-visible", showing);
});

let adminProducts = [];
let adminProductCategoryFilter = "all";

async function loadStorefrontCatalogue() {
    const storefrontUrl = new URL("shopping.html", window.location.href);
    const isLocalServer = window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
    const assetBaseUrl = isLocalServer
        ? new URL("https://bigwealth47-art.github.io/GDSON-SHOPPING/shopping.html")
        : storefrontUrl;
    const response = await fetch(storefrontUrl.href, { cache: "no-store" });
    if (!response.ok) {
        throw new Error("Could not load shopping.html to sync the existing product catalogue.");
    }

    const storefrontDocument = new DOMParser().parseFromString(await response.text(), "text/html");
    return Array.from(storefrontDocument.querySelectorAll(".product-card:not(.admin-added-product)"))
        .map(function(card) {
            const section = card.closest(".featured-products");
            const category = section ? section.id : "uncategorized";
            const title = card.querySelector(".product-info h3");
            const name = String(card.dataset.originalName || card.dataset.name ||
                (title ? title.textContent : "")).trim();
            const catalogId = card.dataset.catalogId ||
                (category + "::" + name.toLowerCase());
            const priceNode = card.querySelector(".product-price");
            const rawPrice = card.dataset.price || (priceNode ? priceNode.textContent : "");
            const images = [1, 2, 3, 4].map(function(index) {
                const source = card.getAttribute("data-image" + index);
                return source ? new URL(source, assetBaseUrl).href : "";
            }).filter(Boolean);

            return {
                catalogId: catalogId,
                name: name,
                price: Number(String(rawPrice).replace(/[^\d.]/g, "")) || 0,
                image: images[0] || "",
                images: images,
                rating: Number(card.dataset.rating || 0),
                category: category,
                description: card.dataset.description || "",
                source: "catalogBase"
            };
        })
        .filter(function(product) {
            return product.name && product.price > 0 && product.images.length > 0;
        });
}

async function compressProductImage(file) {
    let bitmap;
    if (typeof createImageBitmap === "function") {
        bitmap = await createImageBitmap(file);
    } else {
        bitmap = await new Promise(function(resolve, reject) {
            const image = new Image();
            const objectUrl = URL.createObjectURL(file);
            image.onload = function() {
                URL.revokeObjectURL(objectUrl);
                resolve(image);
            };
            image.onerror = function() {
                URL.revokeObjectURL(objectUrl);
                reject(new Error("Could not load selected image."));
            };
            image.src = objectUrl;
        });
    }
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
        if (typeof bitmap.close === "function") bitmap.close();
        throw new Error("Image canvas is unavailable.");
    }

    let compressedBlob = null;
    const maxImageBytes = 90 * 1024;
    const dimensionLimits = [1100, 900, 720, 560, 440];
    const qualities = [0.72, 0.62, 0.52, 0.42, 0.34];
    for (const maxDimension of dimensionLimits) {
        const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        for (const quality of qualities) {
            const candidate = await new Promise(function(resolve, reject) {
                canvas.toBlob(function(blob) {
                    if (blob) resolve(blob);
                    else reject(new Error("Could not compress image."));
                }, "image/webp", quality);
            });
            if (candidate.size <= maxImageBytes) {
                compressedBlob = candidate;
                break;
            }
        }
        if (compressedBlob) break;
    }
    if (typeof bitmap.close === "function") bitmap.close();
    if (!compressedBlob) {
        throw new Error("This image cannot be reduced enough for the free Firestore plan. Choose a smaller image.");
    }

    return await new Promise(function(resolve, reject) {
        const reader = new FileReader();
        reader.onload = function() { resolve(reader.result); };
        reader.onerror = function() { reject(new Error("Could not read compressed image.")); };
        reader.readAsDataURL(compressedBlob);
    });
}

async function compressProductImageSource(source) {
    if (typeof source !== "string" || !source.startsWith("data:")) return source;
    const response = await fetch(source);
    const blob = await response.blob();
    const file = new File([blob], "existing-product-image", {
        type: blob.type || "image/webp"
    });
    return compressProductImage(file);
}

// DISPLAY PRODUCTS
function renderAdminProducts(products) {
    const productList = document.getElementById("admin-product-list");

    if (!productList) return;

    productList.innerHTML = "";

    if (products.length === 0) {
        productList.textContent = "No products found.";
        return;
    }

    const visibleProducts = products.map(function(product, productIndex) {
        return { product: product, productIndex: productIndex };
    }).filter(function(entry) {
        return adminProductCategoryFilter === "all" ||
            String(entry.product.category || "").toLowerCase() === adminProductCategoryFilter;
    });

    if (!visibleProducts.length) {
        productList.textContent = adminProductCategoryFilter === "all"
            ? "No products found."
            : "No products found in this category.";
        return;
    }

    visibleProducts.forEach(function(entry) {
        const product = entry.product;
        const productIndex = entry.productIndex;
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

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit Product";
        editButton.classList.add("edit-product-btn");
        editButton.setAttribute("aria-label", "Edit " + product.name);
        editButton.addEventListener("click", function() {
            openProductEditor(productIndex);
        });
        const productActions = document.createElement("div");
        productActions.classList.add("admin-product-actions");
        productActions.appendChild(editButton);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete Product";
        deleteButton.classList.add("delete-product-btn");
        deleteButton.setAttribute("aria-label", "Delete " + product.name);
        deleteButton.addEventListener("click", async function() {
            if (!window.confirm("Are you sure you want to delete " + product.name + "?")) {
                return;
            }

            deleteButton.disabled = true;
            try {
                const productCloud = await window.gdsonProductCloudReady;
                let localOnlyDelete = false;
                if (product.source === "admin") {
                    await productCloud.saveProduct(Object.assign({}, product, {
                        source: "admin",
                        deleted: true,
                        image: "",
                        images: []
                    }));
                } else if (product.catalogId) {
                    await productCloud.saveProduct(Object.assign({}, product, {
                        source: "catalogOverride",
                        deleted: true
                    }));
                    let overrides = {};
                    try {
                        overrides = JSON.parse(localStorage.getItem("gdsonProductOverrides") || "{}");
                    } catch (error) {
                        overrides = {};
                    }
                    overrides[product.catalogId] = Object.assign({}, product, { deleted: true });
                    localStorage.setItem("gdsonProductOverrides", JSON.stringify(overrides));
                } else {
                    localOnlyDelete = true;
                }

                const deleteIndex = adminProducts.findIndex(function(item) {
                    if (product.firestoreId) return item.firestoreId === product.firestoreId;
                    if (product.catalogId) return item.catalogId === product.catalogId;
                    return item.name === product.name && item.category === product.category &&
                        Number(item.price) === Number(product.price);
                });
                if (deleteIndex >= 0) adminProducts.splice(deleteIndex, 1);
                if (localOnlyDelete) {
                    localStorage.setItem("gdsonProducts", JSON.stringify(adminProducts));
                }
                const totalProducts = document.getElementById("total-products");
                if (totalProducts) totalProducts.textContent = adminProducts.length;

                renderAdminProducts(adminProducts);
            } catch (error) {
                console.error("Product deletion error:", error);
                alert("The product could not be deleted from the shared catalogue. Check the connection and try again.");
                deleteButton.disabled = false;
            }
        });

        productActions.appendChild(deleteButton);
        productItem.appendChild(productActions);

        productList.appendChild(productItem);
    });
}

function openProductEditor(productIndex) {
    const product = adminProducts[productIndex];
    const dialog = document.getElementById("edit-product-dialog");
    const form = document.getElementById("edit-product-form");
    if (!product || !dialog || !form) return;

    document.getElementById("edit-product-name").value = product.name || "";
    document.getElementById("edit-product-price").value = Number(product.price) || "";
    document.getElementById("edit-product-category").value = product.category || "";
    document.getElementById("edit-product-description").value = product.description || "";

    const images = Array.isArray(product.images) && product.images.length
        ? product.images.slice(0, 4)
        : (product.image ? [product.image] : []);
    for (let i = 1; i <= 4; i++) {
        const input = document.getElementById("edit-product-image-" + i);
        const preview = document.getElementById("edit-product-preview-" + i);
        const removeButton = document.querySelector('.edit-image-remove[data-image-index="' + i + '"]');
        input.value = "";
        input.dataset.removeImage = "false";
        preview.src = images[i - 1] || "";
        preview.style.display = images[i - 1] ? "block" : "none";
        if (removeButton) removeButton.hidden = !images[i - 1];
        input.onchange = function() {
            const file = input.files && input.files[0];
            if (!file) return;
            input.dataset.removeImage = "false";
            const previewUrl = URL.createObjectURL(file);
            preview.src = previewUrl;
            preview.style.display = "block";
            if (removeButton) removeButton.hidden = false;
        };
        if (removeButton) {
            removeButton.onclick = function() {
                input.value = "";
                input.dataset.removeImage = "true";
                preview.removeAttribute("src");
                preview.style.display = "none";
                removeButton.hidden = true;
            };
        }
    }

    form.dataset.productIndex = String(productIndex);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
}

// DISPLAY CUSTOMER ORDERS
function renderAdminOrders() {
    const orderList = document.getElementById("admin-order-list");
    const totalOrders = document.getElementById("total-orders");

    const searchInput = document.getElementById("order-search");
    const statusFilter = document.getElementById("order-status-filter");

    if (!orderList) return;

    const orders = getAdminOrders();

    // KEEP TOTAL ORDERS COUNTING ALL ORDERS
    if (totalOrders) {
        totalOrders.textContent = orders.length;
    }

    // CONNECT SEARCH AND FILTER CONTROLS
    if (searchInput) {
        searchInput.oninput = renderAdminOrders;
    }

    if (statusFilter) {
        statusFilter.onchange = renderAdminOrders;
    }

    // GET SEARCH VALUE
    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    // GET SELECTED STATUS
    const selectedStatus = statusFilter
        ? statusFilter.value
        : "all";

    // FILTER ORDERS
    const filteredOrders = orders.filter(function(order) {
        const orderID = String(order.orderID || "").toLowerCase();

        const customerName = String(
            order.customerName || order.customer || ""
        ).toLowerCase();

        const customerEmail = String(
            order.customerEmail || ""
        ).toLowerCase();

        const matchesSearch =
            orderID.includes(searchText) ||
            customerName.includes(searchText) ||
            customerEmail.includes(searchText);

        const orderStatus = order.status || "Pending";

        const matchesStatus =
            selectedStatus === "all" ||
            orderStatus === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    orderList.replaceChildren();

    if (orders.length === 0) {
        orderList.textContent = "No orders available yet.";
        return;
    }

    if (filteredOrders.length === 0) {
        orderList.textContent = "No matching orders found.";
        return;
    }

    // DISPLAY FILTERED ORDERS
    filteredOrders.forEach(function(order) {
        const orderCard = document.createElement("article");
        orderCard.className = "admin-order-item";

        const heading = document.createElement("h3");
        heading.className = "order-title";
        heading.textContent = "Order " + (order.orderID || "Unknown");
        orderCard.appendChild(heading);

        const customer = document.createElement("p");
        customer.className = "order-customer";
        customer.textContent = "Customer: " +
            (order.customerName || order.customer || "Information unavailable");
        orderCard.appendChild(customer);

        const email = document.createElement("p");
        email.className = "order-email";
        email.textContent = "Email: " +
            (order.customerEmail || "Information unavailable");
        orderCard.appendChild(email);

        const deliveryAddress = order.deliveryAddress || {};
        const delivery = document.createElement("p");
        delivery.className = "order-address";
        delivery.textContent = "Delivery Address: " +
            [deliveryAddress.street, deliveryAddress.city, deliveryAddress.state]
                .filter(Boolean).join(", ");
        if (deliveryAddress.phone) {
            delivery.textContent += " · Contact: " + deliveryAddress.phone;
        }
        if (!deliveryAddress.street && !deliveryAddress.city && !deliveryAddress.state) {
            delivery.textContent += "Information unavailable";
        }
        orderCard.appendChild(delivery);

        const date = document.createElement("p");
        date.className = "order-date";
        date.textContent = "Date & time: " + (order.date || "Date unavailable");
        orderCard.appendChild(date);

        const paymentMethod = document.createElement("p");
        paymentMethod.className = "order-payment-method";
        paymentMethod.textContent = "Payment method: " +
            (order.paymentMethod || "Payment method unavailable");
        orderCard.appendChild(paymentMethod);

        const paymentStatus = document.createElement("p");
        paymentStatus.className = "order-payment-status";
        paymentStatus.textContent = "Payment status: " +
            (order.paymentStatus || "Pending verification");
        orderCard.appendChild(paymentStatus);

        const items = document.createElement("ul");
        items.className = "order-products";

        (Array.isArray(order.items) ? order.items : []).forEach(function(item) {
            const row = document.createElement("li");

            row.textContent = (item.quantity || 0) + " × " +
                (item.name || "Product") +
                " — ₦" + Number(item.subtotal || 0).toLocaleString();

            items.appendChild(row);
        });

        orderCard.appendChild(items);

        const total = document.createElement("p");
        total.className = "order-total";
        total.textContent = "Total: ₦" +
            Number(order.total || 0).toLocaleString();
        orderCard.appendChild(total);

        // ORDER DELIVERY STATUS
        const statusLabel = document.createElement("label");
        statusLabel.textContent = "Delivery Status: ";

        const statusSelect = document.createElement("select");
        statusSelect.className = "order-status-select";

        ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"].forEach(function(status) {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            statusSelect.appendChild(option);
        });

        statusSelect.value = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]
            .includes(order.status) ? order.status : "Pending";

        statusSelect.addEventListener("change", async function() {
            const previousStatus = order.status || "Pending";
            const nextStatus = statusSelect.value;
            statusSelect.disabled = true;
            try {
                const orderCloud = await window.gdsonOrderCloudReady;
                await orderCloud.updateOrderStatus(order, nextStatus);
            } catch (error) {
                console.error("Unable to update order status:", error);
                statusSelect.value = previousStatus;
                window.alert("The order status could not be saved. Check your connection and try again.");
            } finally {
                statusSelect.disabled = false;
            }
        });

        statusLabel.appendChild(statusSelect);
        orderCard.appendChild(statusLabel);

        orderList.appendChild(orderCard);
    });
}

// ==================================
// LOAD ADMIN DASHBOARD
// ==================================

document.addEventListener("DOMContentLoaded", async function() {

    const adminAuthGate = document.getElementById("admin-auth-gate");
    const adminAuthForm = document.getElementById("admin-auth-form");
    const adminAuthMessage = document.getElementById("admin-auth-message");
    const adminWelcome = document.getElementById("admin-welcome");
    const adminAuthCard = document.getElementById("admin-auth-card");
    const adminWelcomeSignin = document.getElementById("admin-welcome-signin");
    const globalSearchForm = document.getElementById("admin-global-search");
    const globalSearchInput = document.getElementById("admin-global-search-input");
    const globalSearchResults = document.getElementById("admin-global-search-results");
    const adminAuthThemeToggle = document.getElementById("admin-auth-theme-toggle");
    let adminFirebaseAuth;
    let adminFirebaseAuthSdk;

    function searchAdminContent(query) {
        const needle = query.trim().toLowerCase();
        if (!globalSearchResults || !needle) {
            if (globalSearchResults) {
                globalSearchResults.replaceChildren();
                globalSearchResults.hidden = true;
            }
            return;
        }

        const results = [];
        (Array.isArray(adminProducts) ? adminProducts : []).forEach(function(product) {
            const searchable = [product.name, product.category, product.description].join(" ").toLowerCase();
            if (searchable.includes(needle)) results.push({ type: "Product", label: product.name, section: "products", query: product.name });
        });

        const customers = new Map();
        getAdminOrders().forEach(function(order) {
            const email = String(order.customerEmail || "").trim().toLowerCase();
            if (email && !customers.has(email)) {
                customers.set(email, { name: order.customerName || order.customer || "Unknown customer", email: email });
            }
            const orderSearchable = [order.orderID, order.customerName, order.customer, order.customerEmail,
                order.status, JSON.stringify(order.items || order.products || "")].join(" ").toLowerCase();
            if (orderSearchable.includes(needle)) {
                results.push({ type: "Order", label: "Order " + (order.orderID || "Unknown") + " · " + (order.customerName || order.customer || "Customer"), section: "orders", query: order.orderID || order.customerEmail || needle });
            }
        });
        customers.forEach(function(customer) {
            if ((customer.name + " " + customer.email).toLowerCase().includes(needle)) {
                results.push({ type: "Customer", label: customer.name + " · " + customer.email, section: "customers", query: customer.name });
            }
        });

        globalSearchResults.replaceChildren();
        results.slice(0, 12).forEach(function(result) {
            const option = document.createElement("button");
            option.type = "button";
            option.className = "admin-global-search-result";
            option.setAttribute("role", "option");
            const kind = document.createElement("span");
            kind.className = "admin-global-search-result-type";
            kind.textContent = result.type;
            const label = document.createElement("span");
            label.textContent = result.label;
            option.append(kind, label);
            option.addEventListener("click", function() {
                const target = document.getElementById(result.section);
                if (result.section === "customers") {
                    const input = document.getElementById("customer-search");
                    if (input) { input.value = result.query; input.dispatchEvent(new Event("input", { bubbles: true })); }
                } else if (result.section === "orders") {
                    const input = document.getElementById("order-search");
                    if (input) { input.value = result.query; input.dispatchEvent(new Event("input", { bubbles: true })); }
                } else {
                    adminProductCategoryFilter = "all";
                    const category = document.getElementById("admin-product-category-filter");
                    if (category) category.value = "all";
                    renderAdminProducts(adminProducts);
                }
                if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
                globalSearchResults.hidden = true;
                globalSearchInput.blur();
            });
            globalSearchResults.appendChild(option);
        });
        if (!results.length) {
            const empty = document.createElement("p");
            empty.className = "admin-global-search-empty";
            empty.textContent = "No matching products, customers, or orders.";
            globalSearchResults.appendChild(empty);
        }
        globalSearchResults.hidden = false;
    }

    if (globalSearchInput) globalSearchInput.addEventListener("input", function() { searchAdminContent(globalSearchInput.value); });
    if (globalSearchForm) globalSearchForm.addEventListener("submit", function(event) {
        event.preventDefault();
        searchAdminContent(globalSearchInput ? globalSearchInput.value : "");
        globalSearchResults?.querySelector(".admin-global-search-result")?.click();
    });

    function updateAdminAuthThemeButton() {
        if (!adminAuthThemeToggle) return;
        const isDark = document.documentElement.dataset.theme === "dark";
        const action = isDark ? "light" : "dark";
        const icon = document.getElementById("admin-auth-theme-icon");
        if (icon) icon.textContent = isDark ? "☼" : "☾";
        adminAuthThemeToggle.setAttribute("aria-label", "Switch to " + action + " mode");
        adminAuthThemeToggle.setAttribute("title", "Switch to " + action + " mode");
        adminAuthThemeToggle.setAttribute("aria-pressed", String(isDark));
    }
    updateAdminAuthThemeButton();
    if (adminAuthThemeToggle) {
        adminAuthThemeToggle.addEventListener("click", function() {
            const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
            document.documentElement.dataset.theme = nextTheme;
            try { localStorage.setItem("gdson-theme", nextTheme); } catch (_) {}
            updateAdminAuthThemeButton();
        });
    }

    if (adminWelcomeSignin) {
        adminWelcomeSignin.addEventListener("click", function() {
            if (adminWelcome) adminWelcome.hidden = true;
            if (adminAuthCard) adminAuthCard.hidden = false;
            document.getElementById("admin-auth-email")?.focus();
        });
    }

    document.documentElement.classList.add("admin-auth-pending");

    try {
        const firebaseServices = await window.firebaseReady;
        adminFirebaseAuth = firebaseServices.auth;
        adminFirebaseAuthSdk = firebaseServices.authSdk;
        // FORGOT PASSWORD
const forgotPasswordButton = document.getElementById("admin-forgot-password");

if (forgotPasswordButton) {
    forgotPasswordButton.addEventListener("click", async function() {

        const emailInput = document.getElementById("admin-auth-email");
        const email = emailInput.value.trim();

        if (!email) {
            adminAuthMessage.textContent = "Enter your admin email first.";
            return;
        }

        if (!emailInput.checkValidity()) {
            emailInput.reportValidity();
            adminAuthMessage.textContent = "Enter a valid email address for your Firebase account.";
            return;
        }

        forgotPasswordButton.disabled = true;
        forgotPasswordButton.textContent = "Sending...";

        try {
            await adminFirebaseAuthSdk.sendPasswordResetEmail(
                adminFirebaseAuth,
                email
            );

            adminAuthMessage.textContent =
                "If this email belongs to a Firebase account, a password reset link is on its way. Check your inbox and spam folder, then open the newest email link.";

        } catch (error) {
            console.error("Password reset failed:", error);
            const resetMessages = {
                "auth/invalid-email": "That email address is not valid. Check it and try again.",
                "auth/user-not-found": "No Firebase account was found for that email. Check the exact email used when adding the admin user.",
                "auth/operation-not-allowed": "Email/password sign-in is disabled for this Firebase project. Enable it under Firebase Console > Authentication > Sign-in method.",
                "auth/unauthorized-domain": "This website domain is not authorized for Firebase Authentication. Add the current site domain under Firebase Console > Authentication > Settings > Authorized domains.",
                "auth/too-many-requests": "Firebase temporarily limited password reset requests. Wait a while, then try again.",
                "auth/network-request-failed": "Could not reach Firebase. Check your internet connection and try again."
            };
            adminAuthMessage.textContent = resetMessages[error.code]
                || "Firebase could not send the reset email. Error code: " + (error.code || "unavailable");

        } finally {
            forgotPasswordButton.disabled = false;
            forgotPasswordButton.textContent = "Forgot Password?";
        }
    });
}


        const signedInUser = await new Promise(function(resolve, reject) {
            const unsubscribe = adminFirebaseAuthSdk.onAuthStateChanged(
                adminFirebaseAuth,
                function(user) {
                    unsubscribe();
                    resolve(user);
                },
                reject
            );
        });

        if (!signedInUser || signedInUser.uid !== window.GDSON_ADMIN_UID) {
            if (signedInUser) {
                await adminFirebaseAuthSdk.signOut(adminFirebaseAuth);
            }

            if (adminAuthGate) adminAuthGate.hidden = false;

            if (adminAuthForm) {
                adminAuthForm.addEventListener("submit", async function(event) {
                    event.preventDefault();
                    if (adminAuthMessage) adminAuthMessage.textContent = "";

                    const submitButton = document.getElementById("admin-auth-submit");
                    submitButton.disabled = true;
                    submitButton.textContent = "Signing in...";

                    try {
                        const credential = await adminFirebaseAuthSdk.signInWithEmailAndPassword(
                            adminFirebaseAuth,
                            document.getElementById("admin-auth-email").value.trim(),
                            document.getElementById("admin-auth-password").value
                        );

                        if (credential.user.uid !== window.GDSON_ADMIN_UID) {
                            await adminFirebaseAuthSdk.signOut(adminFirebaseAuth);
                            const authorizationError = new Error("This Firebase account UID does not match the admin UID configured for this site.");
                            authorizationError.code = "admin/not-authorized";
                            throw authorizationError;
                        }

                        window.location.reload();
                    } catch (error) {
                        console.error("Admin sign-in failed:", error);
                        if (adminAuthMessage) {
                            const signInMessages = {
                                "auth/invalid-credential": "Firebase rejected this email/password combination. Use the exact email listed in Firebase Console > Authentication > Users, then reset its password if needed.",
                                "auth/user-not-found": "No Firebase Authentication user was found for that email. Check Firebase Console > Authentication > Users.",
                                "auth/wrong-password": "The password is incorrect. Use Forgot Password? and follow the newest reset email link.",
                                "auth/invalid-email": "Enter a valid email address.",
                                "auth/user-disabled": "This Firebase user is disabled. Re-enable it under Firebase Console > Authentication > Users.",
                                "auth/unauthorized-domain": "This site is not authorized for Firebase Authentication. Add bigwealth47-art.github.io under Firebase Console > Authentication > Settings > Authorized domains.",
                                "auth/api-key-not-valid": "Firebase rejected this site's API key. Check the Firebase configuration and Google Cloud API key restrictions.",
                                "auth/too-many-requests": "Firebase temporarily limited sign-in attempts. Wait a while, then try again.",
                                "auth/network-request-failed": "Could not reach Firebase. Check your internet connection and try again.",
                                "admin/not-authorized": "Firebase accepted the email and password, but this account is not authorized as the site admin. The account UID must match GDSON_ADMIN_UID in firebase-config.js."
                            };
                            adminAuthMessage.textContent = signInMessages[error.code]
                                || "Firebase sign-in failed (" + (error.code || "unknown error") + "). Check the browser console for details, then try again.";
                        }
                    } finally {
                        submitButton.disabled = false;
                        submitButton.textContent = "Sign in";
                    }
                });
            }

            return;
        }

        if (adminAuthGate) adminAuthGate.hidden = true;
        document.documentElement.classList.remove("admin-auth-pending");

        const messagesBadge = document.getElementById("messages-unread-badge");
        const conversations = firebaseServices.firestoreSdk.collection(firebaseServices.db, "supportConversations");
        firebaseServices.firestoreSdk.onSnapshot(conversations, function(snapshot) {
            const unread = snapshot.docs.reduce(function(total, item) {
                return total + (Number(item.data().unreadForAdmin) || 0);
            }, 0);
            if (messagesBadge) {
                messagesBadge.hidden = unread === 0;
                messagesBadge.textContent = unread > 99 ? "99+" : String(unread);
            }
        }, function(error) { console.warn("Unread support count unavailable:", error); });
    } catch (error) {
        console.error("Firebase admin sign-in could not start:", error);
        if (adminAuthGate) adminAuthGate.hidden = false;
        if (adminAuthMessage) {
            adminAuthMessage.textContent = "Firebase could not connect. Check your connection and try again.";
        }
        return;
    }

    const adminThemeToggle = document.getElementById("admin-theme-toggle");

    const adminSignOutButton = document.getElementById("admin-signout-button");
    if (adminSignOutButton) {
        adminSignOutButton.addEventListener("click", async function() {
            adminSignOutButton.disabled = true;
            try {
                await adminFirebaseAuthSdk.signOut(adminFirebaseAuth);
                window.location.reload();
            } catch (error) {
                console.error("Admin sign-out failed:", error);
                adminSignOutButton.disabled = false;
            }
        });
    }

    function updateAdminThemeButton() {
        if (!adminThemeToggle) return;
        const isDark = document.documentElement.dataset.theme === "dark";
        const action = isDark ? "light" : "dark";
        const themeIcon = document.getElementById("admin-theme-icon");
        if (themeIcon) themeIcon.textContent = isDark ? "☼" : "☾";
        adminThemeToggle.setAttribute("aria-label", "Switch to " + action + " mode");
        adminThemeToggle.setAttribute("title", "Switch to " + action + " mode");
        adminThemeToggle.setAttribute("aria-pressed", String(isDark));
        updateAdminAuthThemeButton();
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
        orderList.dataset.view = selectedView;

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
        if (event.key === "gdsonOrders") {
            renderAdminOrders();
            updateCustomerAndSalesStats();
            renderAdminCustomers();
        }
    });

    const orderCloudStatus = document.getElementById("order-cloud-status");
    window.gdsonRemoteOrders = null;
    if (window.gdsonOrderCloudReady) {
        window.gdsonOrderCloudReady.then(function(orderCloud) {
            orderCloud.subscribeAdminOrders(function(orders) {
                window.gdsonRemoteOrders = orders;
                try {
                    localStorage.setItem("gdsonOrders", JSON.stringify(orders));
                } catch (error) {
                    console.warn("Orders are synced, but could not be cached on this device.", error);
                }
                if (orderCloudStatus) {
                    orderCloudStatus.textContent = "Orders are syncing with Firebase in real time.";
                    orderCloudStatus.classList.remove("is-error");
                }
                renderAdminOrders();
                updateCustomerAndSalesStats();
                renderAdminCustomers();
            }, function(error) {
                console.error("Firebase order sync failed:", error);
                if (orderCloudStatus) {
                    orderCloudStatus.textContent = "Order sync is unavailable. Check Firestore rules and connection.";
                    orderCloudStatus.classList.add("is-error");
                }
            });
        }).catch(function(error) {
            console.error("Firebase order sync could not start:", error);
            if (orderCloudStatus) {
                orderCloudStatus.textContent = "Order sync is unavailable. Check Firebase connection.";
                orderCloudStatus.classList.add("is-error");
            }
        });
    }

    try {
        const locallySavedProducts = JSON.parse(localStorage.getItem("gdsonProducts") || "[]");
        adminProducts = Array.isArray(locallySavedProducts) ? locallySavedProducts : [];
    } catch (error) {
        adminProducts = [];
    }

    const totalProducts = document.getElementById("total-products");
    const categoryFilter = document.getElementById("admin-product-category-filter");

    if (categoryFilter) {
        adminProductCategoryFilter = categoryFilter.value || "all";
        categoryFilter.addEventListener("change", function() {
            adminProductCategoryFilter = categoryFilter.value || "all";
            renderAdminProducts(adminProducts);
        });
    }

    if (totalProducts) {
        totalProducts.textContent = adminProducts.length;
    }

    renderAdminProducts(adminProducts);

    const productCloudStatus = document.getElementById("product-cloud-status");
    if (window.gdsonProductCloudReady) {
        window.gdsonProductCloudReady.then(async function(productCloud) {
            let storefrontProductCount = 0;
            let storefrontSyncFailed = false;
            try {
                if (productCloudStatus) {
                    productCloudStatus.textContent = "Syncing the existing storefront catalogue with Firebase...";
                    productCloudStatus.classList.remove("is-error");
                }
                const storefrontProducts = await loadStorefrontCatalogue();
                const syncResult = await productCloud.syncCatalogueBase(storefrontProducts);
                storefrontProductCount = syncResult.total;
            } catch (error) {
                storefrontSyncFailed = true;
                console.error("The existing storefront catalogue could not be synced:", error);
                if (productCloudStatus) {
                    productCloudStatus.textContent = "Could not load all existing products from shopping.html. Check the connection and try again.";
                    productCloudStatus.classList.add("is-error");
                }
            }

            productCloud.subscribe(function(products) {
                let localProducts = [];
                try {
                    localProducts = JSON.parse(localStorage.getItem("gdsonProducts") || "[]");
                    if (!Array.isArray(localProducts)) localProducts = [];
                } catch (error) {
                    localProducts = [];
                }

                const overrideMap = {};
                products.filter(function(product) {
                    return product.source === "catalogOverride" && product.catalogId;
                }).forEach(function(product) {
                    const copy = Object.assign({}, product);
                    delete copy.firestoreId;
                    delete copy.updatedAt;
                    overrideMap[product.catalogId] = copy;
                });

                if (products.length > 0) {
                    try {
                        localStorage.setItem("gdsonProductOverrides", JSON.stringify(overrideMap));
                    } catch (error) {
                        console.warn("Could not cache product edits locally:", error);
                    }
                }

                const cloudCatalogue = products.filter(function(product) {
                    return product.source === "catalogBase" && product.catalogId;
                });
                const staticProducts = (cloudCatalogue.length
                    ? cloudCatalogue
                    : localProducts.filter(function(product) {
                        return product.source !== "admin";
                    })
                ).map(function(product) {
                    return Object.assign({}, product, overrideMap[product.catalogId] || {}, {
                        source: "catalogBase"
                    });
                }).filter(function(product) {
                    return !product.deleted;
                });
                const allCloudAdminProducts = products.filter(function(product) {
                    return product.source === "admin";
                });
                const localOnlyProducts = localProducts.filter(function(product) {
                    if (product.source !== "admin") return false;
                    return !allCloudAdminProducts.some(function(cloudProduct) {
                        return cloudProduct.name === product.name &&
                            cloudProduct.category === product.category;
                    });
                });
                const cloudProducts = allCloudAdminProducts.filter(function(product) {
                    return !product.deleted;
                });

                adminProducts = staticProducts.concat(localOnlyProducts, cloudProducts);
                if (totalProducts) totalProducts.textContent = adminProducts.length;
                renderAdminProducts(adminProducts);
                if (productCloudStatus) {
                    productCloudStatus.textContent = localOnlyProducts.length
                        ? "Cloud sync is active. " + localOnlyProducts.length +
                            " older product(s) exist only in this browser; edit each to sync it."
                        : storefrontSyncFailed
                            ? "Some existing products did not sync. Refresh this dashboard to retry."
                            : "Product catalogue synced with Firebase across devices (" +
                                (cloudCatalogue.length || storefrontProductCount) + " existing products).";
                    productCloudStatus.classList.toggle("is-error", storefrontSyncFailed || Boolean(localOnlyProducts.length));
                }
            }, function(error) {
                console.error("Product catalogue sync failed:", error);
                if (productCloudStatus) {
                    productCloudStatus.textContent = "Cloud sync is unavailable. Check the Firestore rules and connection.";
                    productCloudStatus.classList.add("is-error");
                }
            }, { admin: true });
        }).catch(function(error) {
            console.error("Could not connect the product catalogue:", error);
            if (productCloudStatus) {
                productCloudStatus.textContent = "Could not connect to the Firebase product catalogue.";
                productCloudStatus.classList.add("is-error");
            }
        });
    }

    renderAdminOrders();
    updateCustomerAndSalesStats();
    renderAdminCustomers();

    const editProductDialog = document.getElementById("edit-product-dialog");
    const editProductForm = document.getElementById("edit-product-form");
    const closeProductEditor = function() {
        if (editProductDialog && editProductDialog.open) editProductDialog.close();
        else if (editProductDialog) editProductDialog.removeAttribute("open");
    };

    ["cancel-product-edit", "cancel-product-edit-secondary"].forEach(function(id) {
        const button = document.getElementById(id);
        if (button) button.addEventListener("click", closeProductEditor);
    });

    if (editProductDialog) {
        editProductDialog.addEventListener("click", function(event) {
            if (event.target === editProductDialog) closeProductEditor();
        });
    }

    if (editProductForm) {
        editProductForm.addEventListener("submit", async function(event) {
            event.preventDefault();
            const productIndex = Number(editProductForm.dataset.productIndex);
            const currentProduct = adminProducts[productIndex];
            if (!currentProduct) return;

            const saveButton = document.getElementById("save-product-edit");
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
            try {
                const existingImages = Array.isArray(currentProduct.images) && currentProduct.images.length
                    ? currentProduct.images.slice(0, 4)
                    : (currentProduct.image ? [currentProduct.image] : []);
                const images = [];
                for (let i = 1; i <= 4; i++) {
                    const input = document.getElementById("edit-product-image-" + i);
                    const selectedFile = input.files && input.files[0];
                    const image = input.dataset.removeImage === "true"
                        ? ""
                        : (selectedFile
                            ? await compressProductImage(selectedFile)
                            : await compressProductImageSource(existingImages[i - 1]));
                    if (image) images.push(image);
                }

                const updatedProduct = {
                    ...currentProduct,
                    name: document.getElementById("edit-product-name").value.trim(),
                    price: Number(document.getElementById("edit-product-price").value),
                    category: document.getElementById("edit-product-category").value,
                    description: document.getElementById("edit-product-description").value.trim(),
                    images: images,
                    image: images[0] || ""
                };

                if (!updatedProduct.name || !Number.isFinite(updatedProduct.price) || updatedProduct.price <= 0 ||
                    !updatedProduct.category || !updatedProduct.description || !images.length) {
                    alert("Enter the product details and keep or choose at least one image.");
                    return;
                }

                updatedProduct.source = currentProduct.source === "admin"
                    ? "admin"
                    : (currentProduct.catalogId ? "catalogOverride" : "admin");
                const productCloud = await window.gdsonProductCloudReady;
                const cloudProduct = await productCloud.saveProduct(updatedProduct);
                updatedProduct.firestoreId = cloudProduct.firestoreId;
                updatedProduct.id = cloudProduct.id;

                const currentIndex = adminProducts.findIndex(function(item) {
                    if (currentProduct.firestoreId) return item.firestoreId === currentProduct.firestoreId;
                    if (currentProduct.catalogId) return item.catalogId === currentProduct.catalogId;
                    return item === currentProduct;
                });
                if (currentIndex >= 0) adminProducts[currentIndex] = updatedProduct;

                if (updatedProduct.catalogId) {
                    let overrides = {};
                    try {
                        overrides = JSON.parse(localStorage.getItem("gdsonProductOverrides")) || {};
                    } catch (error) {
                        overrides = {};
                    }
                    overrides[updatedProduct.catalogId] = {
                        name: updatedProduct.name,
                        price: updatedProduct.price,
                        category: updatedProduct.category,
                        description: updatedProduct.description,
                        image: updatedProduct.image,
                        images: updatedProduct.images
                    };
                    localStorage.setItem("gdsonProductOverrides", JSON.stringify(overrides));
                }

                const totalProducts = document.getElementById("total-products");
                if (totalProducts) totalProducts.textContent = adminProducts.length;
                renderAdminProducts(adminProducts);
                closeProductEditor();
            } catch (error) {
                console.error("Product update error:", error);
                alert("Unable to update product. Try using smaller images.");
            } finally {
                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";
            }
        });
    }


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
                    id: "admin-" + (window.crypto && crypto.randomUUID
                        ? crypto.randomUUID()
                        : Date.now().toString(36) + Math.random().toString(36).slice(2)),
                    name: name,
                    price: price,
                    category: category,
                    image: images[0],
                    images: images,
                    rating: 0,
                    description: description,
                    source: "admin"
                };

                const productCloud = await window.gdsonProductCloudReady;
                const cloudProduct = await productCloud.saveProduct(newProduct);
                newProduct.firestoreId = cloudProduct.firestoreId;

                adminProducts = adminProducts.filter(function(product) {
                    return product.firestoreId !== cloudProduct.firestoreId && product.id !== cloudProduct.id;
                });
                adminProducts.push(newProduct);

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

                alert("Product added and synced with Firebase!");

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
// CUSTOMER MANAGEMENT
function renderAdminCustomersLegacy() {
    const customerList = document.getElementById("admin-customer-list");

    if (!customerList) return;

    let orders = [];

    try {
        orders = JSON.parse(localStorage.getItem("gdsonOrders")) || [];
        if (!Array.isArray(orders)) orders = [];
    } catch (error) {
        orders = [];
    }

    customerList.replaceChildren();

    if (orders.length === 0) {
        customerList.textContent = "No customer records available yet.";
        return;
    }

    // GROUP ORDERS BY CUSTOMER EMAIL
    const customers = new Map();

    orders.forEach(function(order) {
        const email = (order.customerEmail || "").trim().toLowerCase();

        if (!email) return;

        if (!customers.has(email)) {
            customers.set(email, {
                name: order.customerName || order.customer || "Unknown",
                email: email,
                phone: order.customerPhone || "Not provided",
                address: order.deliveryAddress || "Not provided",
                orders: [],
                totalSpent: 0
            });
        }

        const customer = customers.get(email);

        customer.orders.push(order);
        customer.totalSpent += Number(order.total) || 0;

        if (order.customerPhone) {
            customer.phone = order.customerPhone;
        }

        if (order.deliveryAddress) {
            customer.address = order.deliveryAddress;
        }
    });

    if (customers.size === 0) {
        customerList.textContent = "No customer records available yet.";
        return;
    }

    customers.forEach(function(customer) {
        const card = document.createElement("article");
        card.className = "admin-customer-card";

        const heading = document.createElement("h3");
        heading.textContent = customer.name;
        card.appendChild(heading);

        const email = document.createElement("p");
        email.textContent = "Email: " + customer.email;
        card.appendChild(email);

        const phone = document.createElement("p");
        phone.textContent = "Phone: " + customer.phone;
        card.appendChild(phone);

        const address = document.createElement("p");
        address.textContent = "Delivery Address: " + customer.address;
        card.appendChild(address);

        const orderCount = document.createElement("p");
        orderCount.textContent = "Total Orders: " + customer.orders.length;
        card.appendChild(orderCount);

        const spending = document.createElement("p");
        spending.textContent = "Total Spending: ₦" +
            customer.totalSpent.toLocaleString();
        card.appendChild(spending);

        const historyHeading = document.createElement("h4");
        historyHeading.textContent = "Order History";
        card.appendChild(historyHeading);

        customer.orders.forEach(function(order) {
            const history = document.createElement("p");

            history.textContent =
                (order.orderID || "Unknown Order") +
                " — ₦" + Number(order.total || 0).toLocaleString() +
                " — " + (order.status || "Pending");

            card.appendChild(history);
        });

        customerList.appendChild(card);
    });
}

function getAdminOrders() {
    if (Array.isArray(window.gdsonRemoteOrders)) return window.gdsonRemoteOrders;
    try {
        const orders = JSON.parse(localStorage.getItem("gdsonOrders")) || [];
        return Array.isArray(orders) ? orders : [];
    } catch (error) {
        return [];
    }
}

function updateCustomerAndSalesStats() {
    const orders = getAdminOrders();
    const customerEmails = new Set(orders.map(function(order) {
        return String(order.customerEmail || "").trim().toLowerCase();
    }).filter(Boolean));
    const customerCount = document.getElementById("total-customers");
    const salesTotal = document.getElementById("total-sales");
    if (customerCount) customerCount.textContent = customerEmails.size;
    if (salesTotal) {
        const total = orders.reduce(function(sum, order) {
            return sum + (Number(order.total) || 0);
        }, 0);
        salesTotal.textContent = "₦" + total.toLocaleString();
    }
    if (typeof updateAdminCharts === "function") {
    updateAdminCharts(orders);
}
}

function renderAdminCustomers() {
    const customerList = document.getElementById("admin-customer-list");
    if (!customerList) return;

    const searchInput = document.getElementById("customer-search");
    const historyPanel = document.getElementById("admin-customer-orders");
    const historyDetails = document.getElementById("admin-customer-order-details");
    const selectedEmail = customerList.dataset.selectedEmail || "";
    const customers = new Map();

    getAdminOrders().forEach(function(order) {
        const email = String(order.customerEmail || "").trim().toLowerCase();
        if (!email) return;
        const address = order.deliveryAddress && typeof order.deliveryAddress === "object"
            ? order.deliveryAddress : {};
        let customer = customers.get(email);
        if (!customer) {
            customer = {
                name: order.customerName || order.customer || "Unknown",
                email: email,
                phone: "Not provided",
                address: "Not provided",
                orders: []
            };
            customers.set(email, customer);
        }
        customer.orders.push(order);
        customer.phone = order.customerPhone || address.phone || customer.phone;
        const formattedAddress = [address.street, address.city, address.state].filter(Boolean).join(", ");
        customer.address = formattedAddress ||
            (typeof order.deliveryAddress === "string" ? order.deliveryAddress : customer.address);
    });

    customerList.replaceChildren();
    if (!customers.size) {
        customerList.textContent = "No customer records available yet.";
        if (historyPanel) historyPanel.hidden = true;
        return;
    }

    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const matchingCustomers = Array.from(customers.values()).filter(function(customer) {
        return customer.name.toLowerCase().includes(query) || customer.email.includes(query);
    });
    if (searchInput) searchInput.oninput = renderAdminCustomers;
    if (!matchingCustomers.length) {
        customerList.textContent = "No customers match your search.";
        if (historyPanel) historyPanel.hidden = true;
        return;
    }

    matchingCustomers.forEach(function(customer) {
        const card = document.createElement("article");
        card.className = "admin-customer-card";
        const select = document.createElement("button");
        select.type = "button";
        select.className = "admin-customer-select";
        select.setAttribute("aria-pressed", String(customer.email === selectedEmail));
        select.textContent = customer.name + " · " + customer.email + " · " +
            customer.orders.length + " order" + (customer.orders.length === 1 ? "" : "s");
        select.addEventListener("click", function() {
            customerList.dataset.selectedEmail = customer.email;
            renderAdminCustomers();
        });
        const contact = document.createElement("p");
        contact.textContent = "Phone: " + customer.phone + " · Delivery address: " + customer.address;
        const firstPurchase = document.createElement("p");
        const oldestOrder = customer.orders[customer.orders.length - 1];
        firstPurchase.textContent = "First purchase: " + (oldestOrder.date || "Date unavailable");
        card.append(select, contact, firstPurchase);
        customerList.appendChild(card);
    });

    const selected = customers.get(selectedEmail);
    if (!selected || !matchingCustomers.some(function(customer) { return customer.email === selectedEmail; })) {
        if (historyPanel) historyPanel.hidden = true;
        return;
    }
    if (!historyPanel || !historyDetails) return;
    historyPanel.hidden = false;
    historyDetails.replaceChildren();
    selected.orders.forEach(function(order) {
        const article = document.createElement("article");
        article.className = "admin-customer-order";
        const title = document.createElement("h4");
        title.textContent = (order.orderID || "Order") + " · ₦" + Number(order.total || 0).toLocaleString();
        const metadata = document.createElement("p");
        metadata.textContent = (order.date || "Date unavailable") + " · " +
            (order.paymentMethod || "Payment method unavailable") + " · " + (order.status || "Pending");
        const products = document.createElement("ul");
        (Array.isArray(order.items) ? order.items : []).forEach(function(item) {
            const product = document.createElement("li");
            product.textContent = (item.name || "Product") + " × " + (Number(item.quantity) || 1);
            products.appendChild(product);
        });
        article.append(title, metadata, products);
        historyDetails.appendChild(article);
    });
}
