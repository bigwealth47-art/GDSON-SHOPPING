// Shared Firestore order storage for GDSON-SHOPPING.
// Customer order details are readable only by the admin. Customers can read
// a separate, minimal status record when they provide their unguessable order ID.
(function() {
    window.gdsonRemoteOrders = null;

    window.gdsonOrderCloudReady = window.firebaseReady.then(function(services) {
        const db = services.db;
        const sdk = services.firestoreSdk;
        const ordersRef = sdk.collection(db, "orders");
        const adminUid = window.GDSON_ADMIN_UID;

        function isAdmin(user) {
            return Boolean(user && user.uid === adminUid);
        }

        async function createCustomerOrder(order) {
            const orderId = String(order.orderID || "");
            if (!/^GDS-[a-f0-9]{32}$/.test(orderId)) {
                throw new Error("A secure order ID could not be created. Please try again.");
            }

            const batch = sdk.writeBatch(db);
            const orderRef = sdk.doc(db, "orders", orderId);
            const statusRef = sdk.doc(db, "orderStatus", orderId);
            const orderData = Object.assign({}, order, {
                createdAt: sdk.serverTimestamp(),
                updatedAt: sdk.serverTimestamp()
            });
            batch.set(orderRef, orderData);
            batch.set(statusRef, {
                orderID: orderId,
                status: "Pending",
                updatedAt: sdk.serverTimestamp()
            });
            await batch.commit();
            return Object.assign({}, order, { firestoreId: orderId });
        }

        function subscribeAdminOrders(onOrders, onError) {
            if (!isAdmin(services.auth.currentUser)) {
                if (onError) onError(new Error("Sign in with the approved admin account to view orders."));
                return function() {};
            }

            let firstSnapshot = true;
            let stopped = false;
            const unsubscribe = sdk.onSnapshot(ordersRef, async function(snapshot) {
                if (firstSnapshot) {
                    firstSnapshot = false;
                    try {
                        let legacyOrders = [];
                        try {
                            legacyOrders = JSON.parse(localStorage.getItem("gdsonOrders") || "[]");
                            if (!Array.isArray(legacyOrders)) legacyOrders = [];
                        } catch (error) {
                            legacyOrders = [];
                        }

                        const existingIds = new Set(snapshot.docs.map(function(item) { return item.id; }));
                        const missing = legacyOrders.filter(function(order) {
                            return order && order.orderID && !existingIds.has(String(order.orderID));
                        });
                        for (let i = 0; i < missing.length; i += 200) {
                            const batch = sdk.writeBatch(db);
                            missing.slice(i, i + 200).forEach(function(order) {
                                const id = String(order.orderID);
                                const orderData = Object.assign({}, order, {
                                    updatedAt: sdk.serverTimestamp()
                                });
                                batch.set(sdk.doc(db, "orders", id), orderData);
                                batch.set(sdk.doc(db, "orderStatus", id), {
                                    orderID: id,
                                    status: order.status || "Pending",
                                    updatedAt: sdk.serverTimestamp()
                                });
                            });
                            await batch.commit();
                        }
                        if (missing.length) return;
                    } catch (error) {
                        if (!stopped && onError) onError(error);
                    }
                }

                if (!stopped) {
                    const orders = snapshot.docs.map(function(item) {
                        return Object.assign({}, item.data(), { firestoreId: item.id });
                    });
                    orders.sort(function(a, b) {
                        const timeA = a.createdAt && a.createdAt.toMillis
                            ? a.createdAt.toMillis() : Date.parse(a.date || "") || 0;
                        const timeB = b.createdAt && b.createdAt.toMillis
                            ? b.createdAt.toMillis() : Date.parse(b.date || "") || 0;
                        return timeB - timeA;
                    });
                    onOrders(orders);
                }
            }, function(error) {
                if (!stopped && onError) onError(error);
            });

            return function() {
                stopped = true;
                unsubscribe();
            };
        }

        async function updateOrderStatus(order, status) {
            if (!isAdmin(services.auth.currentUser)) {
                throw new Error("Sign in with the approved admin account to change order status.");
            }
            const allowedStatuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
            if (!allowedStatuses.includes(status)) throw new Error("Choose a valid order status.");

            const id = String(order.firestoreId || order.orderID || "");
            if (!id) throw new Error("This order does not have a cloud ID.");

            const batch = sdk.writeBatch(db);
            batch.update(sdk.doc(db, "orders", id), {
                status: status,
                updatedAt: sdk.serverTimestamp()
            });
            batch.set(sdk.doc(db, "orderStatus", id), {
                orderID: id,
                status: status,
                updatedAt: sdk.serverTimestamp()
            });
            await batch.commit();
        }

        function subscribeOrderStatus(orderId, onStatus, onError) {
            const suppliedId = String(orderId || "").trim();
            const match = suppliedId.match(/^GDS-([A-F0-9]{32}|[0-9]{10,})$/i);
            if (!match) {
                if (onError) onError(new Error("Enter the full order ID shown on your confirmation."));
                return function() {};
            }
            const id = "GDS-" + match[1].toLowerCase();

            return sdk.onSnapshot(sdk.doc(db, "orderStatus", id), function(snapshot) {
                if (!snapshot.exists()) {
                    onStatus(null);
                    return;
                }
                onStatus(snapshot.data().status || "Pending");
            }, onError);
        }

        return {
            createCustomerOrder: createCustomerOrder,
            subscribeAdminOrders: subscribeAdminOrders,
            updateOrderStatus: updateOrderStatus,
            subscribeOrderStatus: subscribeOrderStatus
        };
    });
})();
