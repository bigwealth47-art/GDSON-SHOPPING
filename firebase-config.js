// Shared Firebase setup for this vanilla JavaScript site.
// This web configuration is public client configuration; Security Rules protect data.
(function() {
    const firebaseConfig = {
        apiKey: "AIzaSyAQLb3hKIJZH9shPqpIzv84uNdl6HI6e84",
        authDomain: "gdson-shopping.firebaseapp.com",
        projectId: "gdson-shopping",
        storageBucket: "gdson-shopping.firebasestorage.app",
        messagingSenderId: "729506739177",
        appId: "1:729506739177:web:30d702b7b1139f70379178"
    };

    const sdkRoot = "https://www.gstatic.com/firebasejs/13.4.0";

    window.GDSON_ADMIN_UID = "XL5A65h9L2Z1JXIypUeKPYyO01X2";
    window.firebaseReady = Promise.all([
        import(sdkRoot + "/firebase-app.js"),
        import(sdkRoot + "/firebase-auth.js"),
        import(sdkRoot + "/firebase-firestore.js"),
        import(sdkRoot + "/firebase-storage.js")
    ]).then(function(modules) {
        const appSdk = modules[0];
        const authSdk = modules[1];
        const firestoreSdk = modules[2];
        const storageSdk = modules[3];
        const app = appSdk.initializeApp(firebaseConfig);
        const services = {
            app: app,
            auth: authSdk.getAuth(app),
            db: firestoreSdk.getFirestore(app),
            storage: storageSdk.getStorage(app),
            authSdk: authSdk,
            firestoreSdk: firestoreSdk,
            storageSdk: storageSdk
        };

        window.firebaseServices = services;
        console.info("GDSON-SHOPPING connected to Firebase.");
        return services;
    }).catch(function(error) {
        console.error("Firebase could not be initialized:", error);
        throw error;
    });
})();
