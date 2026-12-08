// Free-plan product sync for GDSON-SHOPPING.
// Product records and small, compressed image data are stored in Firestore.
// This avoids requiring a Cloud Storage bucket (which currently requires Blaze).
(function() {
    const MAX_PRODUCT_BYTES = 700 * 1024;

    function makeLegacyId(value, index) {
        const input = String(index) + "|" + String(value.name || "") + "|" +
            String(value.category || "") + "|" + String(value.price || "") + "|" +
            String((value.images || [value.image || ""])[0] || "").length;
        let hash = 2166136261;
        for (let i = 0; i < input.length; i++) {
            hash ^= input.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return "legacy-" + (hash >>> 0).toString(16);
    }

    function productDocument(product) {
        const copy = Object.assign({}, product);
        delete copy.firestoreId;
        delete copy.updatedAt;
        copy.updatedAt = undefined;
        Object.keys(copy).forEach(function(key) {
            if (copy[key] === undefined) delete copy[key];
        });
        return copy;
    }

    function fitsFirestoreDocument(value) {
        return new TextEncoder().encode(JSON.stringify(value)).length <= MAX_PRODUCT_BYTES;
    }

    function readLegacyData() {
        let savedProducts = [];
        let savedOverrides = {};
        try {
            savedProducts = JSON.parse(localStorage.getItem("gdsonProducts") || "[]");
            if (!Array.isArray(savedProducts)) savedProducts = [];
        } catch (error) {
            savedProducts = [];
        }
        try {
            savedOverrides = JSON.parse(localStorage.getItem("gdsonProductOverrides") || "{}");
            if (!savedOverrides || typeof savedOverrides !== "object") savedOverrides = {};
        } catch (error) {
            savedOverrides = {};
        }
        return { products: savedProducts, overrides: savedOverrides };
    }

    window.gdsonRemoteProducts = null;
    window.gdsonProductCloudReady = window.firebaseReady.then(function(services) {
        const db = services.db;
        const sdk = services.firestoreSdk;
        const productsRef = sdk.collection(db, "products");

        async function seedLegacyCatalogue() {
            const legacy = readLegacyData();
            const batch = sdk.writeBatch(db);
            let queued = 0;
            let skipped = 0;
            const writes = [];

            legacy.products.forEach(function(product, index) {
                if (!product || product.source !== "admin") return;
                const id = product.firestoreId || product.id || makeLegacyId(product, index);
                const data = Object.assign({}, productDocument(product), {
                    id: id,
                    source: "admin"
                });
                if (!fitsFirestoreDocument(data)) {
                    skipped++;
                    return;
                }
                writes.push({ id: id, data: data });
            });

            Object.keys(legacy.overrides).forEach(function(catalogId) {
                const data = Object.assign({}, legacy.overrides[catalogId], {
                    catalogId: catalogId,
                    source: "catalogOverride"
                });
                const id = "catalog-" + encodeURIComponent(catalogId);
                if (!fitsFirestoreDocument(data)) {
                    skipped++;
                    return;
                }
                writes.push({ id: id, data: data });
            });

            for (let i = 0; i < writes.length; i++) {
                batch.set(sdk.doc(db, "products", writes[i].id), writes[i].data);
                queued++;
                if (queued === 450 || i === writes.length - 1) {
                    await batch.commit();
                    if (i < writes.length - 1) {
                        // A fresh batch is needed after each Firestore batch commit.
                        return { skipped: skipped, written: writes.length, remaining: writes.slice(i + 1) };
                    }
                }
            }
            return { skipped: skipped, written: writes.length, remaining: [] };
        }

        function subscribe(onProducts, onError, options) {
            const isAdmin = Boolean(options && options.admin);
            let firstSnapshot = true;
            let stopped = false;
            const unsubscribe = sdk.onSnapshot(productsRef, async function(snapshot) {
                if (firstSnapshot && isAdmin && snapshot.empty) {
                    firstSnapshot = false;
                    try {
                        const result = await seedLegacyCatalogue();
                        if (result.remaining.length) {
                            for (let i = 0; i < result.remaining.length; i += 450) {
                                const batch = sdk.writeBatch(db);
                                result.remaining.slice(i, i + 450).forEach(function(item) {
                                    batch.set(sdk.doc(db, "products", item.id), item.data);
                                });
                                await batch.commit();
                            }
                        }
                        if (result.skipped && onError) {
                            onError(new Error(result.skipped + " older product(s) have images too large for Firestore. Replace those images to sync them."));
                        }
                        if (!result.written && !stopped) onProducts([]);
                    } catch (error) {
                        if (!stopped && onError) onError(error);
                    }
                    return;
                }
                firstSnapshot = false;
                if (!stopped) {
                    onProducts(snapshot.docs.map(function(item) {
                        return Object.assign({}, item.data(), { firestoreId: item.id });
                    }));
                }
            }, function(error) {
                if (!stopped && onError) onError(error);
            });

            return function() {
                stopped = true;
                unsubscribe();
            };
        }

        async function saveProduct(product) {
            const existingId = product.firestoreId || product.id;
            const data = productDocument(product);
            const id = existingId || (data.catalogId
                ? "catalog-" + encodeURIComponent(data.catalogId)
                : "admin-" + (window.crypto && crypto.randomUUID
                    ? crypto.randomUUID()
                    : Date.now().toString(36) + Math.random().toString(36).slice(2)));
            delete data.firestoreId;
            data.id = id;
            if (!fitsFirestoreDocument(data)) {
                throw new Error("This product and its images are too large for Firestore. Choose smaller images and try again.");
            }
            data.updatedAt = sdk.serverTimestamp();
            await sdk.setDoc(sdk.doc(db, "products", id), data);
            return Object.assign({}, data, { firestoreId: id });
        }

        async function deleteProduct(product) {
            const id = product.firestoreId || product.id || (product.catalogId
                ? "catalog-" + encodeURIComponent(product.catalogId)
                : "");
            if (!id) throw new Error("This product does not have a cloud ID yet.");
            await sdk.deleteDoc(sdk.doc(db, "products", id));
        }

        return {
            subscribe: subscribe,
            saveProduct: saveProduct,
            deleteProduct: deleteProduct,
            fitsFirestoreDocument: fitsFirestoreDocument
        };
    });
})();
