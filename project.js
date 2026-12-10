document.addEventListener("click", function(event) {
    const toggle = event.target.closest(".password-visibility-toggle");
    if (!toggle) return;

    const password = document.getElementById(toggle.getAttribute("aria-controls"));
    if (!password) return;

    const showing = password.type === "password";
    password.type = showing ? "text" : "password";
    toggle.setAttribute("aria-label", showing ? "Hide password" : "Show password");
    toggle.setAttribute("aria-pressed", String(showing));
    toggle.classList.toggle("is-visible", showing);
});

const signinForm = document.getElementById("signin-form");

if (signinForm) {
    signinForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value.trim();
        const loginMessage = document.getElementById("login-message");

        const submit = signinForm.querySelector('[type="submit"]');
        if (submit) submit.disabled = true;
        try {
            const services = await window.firebaseReady;
            await services.authSdk.signInWithEmailAndPassword(services.auth, email, password);
            if (loginMessage) {
                loginMessage.textContent = "Signed in successfully.";
                loginMessage.classList.remove("is-error");
                loginMessage.classList.add("is-success");
            }
            window.setTimeout(function() { window.location.href = "shopping.html"; }, 500);
        } catch (error) {
            if (loginMessage) {
                loginMessage.textContent = error.code === "auth/invalid-credential"
                    ? "Email or password is incorrect."
                    : "Sign in failed. Check your details and try again.";
                loginMessage.classList.remove("is-success");
                loginMessage.classList.add("is-error");
            }
        } finally { if (submit) submit.disabled = false; }
    });
}

const signupForm = document.getElementById("signup-form");

if (signupForm) {
    signupForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const password = document.getElementById("signup-password").value;
        const confirmPassword = document.getElementById("confirm-password").value;
        const signupMessage = document.getElementById("signup-message");

        if (!signupMessage) return;

        if (password !== confirmPassword) {
            signupMessage.textContent = "Passwords do not match. Please try again.";
            signupMessage.classList.remove("is-success");
            signupMessage.classList.add("is-error");
            return;
        }

        const submit = signupForm.querySelector('[type="submit"]');
        if (submit) submit.disabled = true;
        try {
            const services = await window.firebaseReady;
            const credential = await services.authSdk.createUserWithEmailAndPassword(
                services.auth, document.getElementById("signup-email").value.trim(), password);
            await services.authSdk.updateProfile(credential.user, {
                displayName: document.getElementById("signup-fullname").value.trim()
            });
            signupMessage.textContent = "Account created successfully.";
            signupMessage.classList.remove("is-error");
            signupMessage.classList.add("is-success");
            window.setTimeout(function() { window.location.href = "shopping.html"; }, 500);
        } catch (error) {
            const messages = {
                "auth/email-already-in-use": "An account already uses that email. Please sign in.",
                "auth/weak-password": "Choose a password with at least 6 characters.",
                "auth/invalid-email": "Enter a valid email address.",
                "auth/operation-not-allowed": "Email and password sign-up is not enabled for this Firebase project."
            };
            signupMessage.textContent = messages[error.code] || "Account creation failed. Check your connection and try again.";
            signupMessage.classList.remove("is-success");
            signupMessage.classList.add("is-error");
        } finally { if (submit) submit.disabled = false; }
    });
}

const signinSection = document.querySelector(".signin-section");
const signinContainer = document.querySelector(".signin-container");
const infoSections = document.querySelectorAll(".info-section");
const shoppingIntro = document.querySelector(".shopping-intro");
const shoppingVisual = document.querySelector(".shopping-visual");
const signinRequiredMessage = document.getElementById("signin-required-message");
const signinPanel = document.getElementById("signin-panel");
const signupPanel = document.getElementById("signup-panel");
const navLinks = document.querySelectorAll(".nav-link");

if (signinSection && signinContainer && shoppingIntro && shoppingVisual) {
    signinSection.style.display = "flex";
    shoppingIntro.style.display = "block";
    signinContainer.style.display = "none";
    shoppingVisual.style.display = "flex";
    signinSection.classList.remove("signin-open");

    function showAuthPanel(panel) {
        if (signinPanel) signinPanel.hidden = panel !== "signin";
        if (signupPanel) signupPanel.hidden = panel !== "signup";
        if (signinRequiredMessage) signinRequiredMessage.hidden = true;

        ["login-message", "signup-message"].forEach(function(id) {
            const message = document.getElementById(id);
            if (message) {
                message.textContent = "";
                message.classList.remove("is-success", "is-error");
            }
        });
    }

    function openSignin(showRequiredMessage) {
        showAuthPanel("signin");
        infoSections.forEach(function(section) {
            section.style.display = "none";
        });

        signinSection.style.display = "flex";
        shoppingIntro.style.display = "block";
        shoppingVisual.style.display = "flex";
        signinContainer.style.display = "block";
        signinSection.classList.add("signin-open");

        if (signinRequiredMessage) {
            signinRequiredMessage.hidden = !showRequiredMessage;
        }

        const shopNow = document.getElementById("shop-now");
        if (shopNow) shopNow.setAttribute("aria-expanded", "true");
    }

    function closeSignin() {
        signinSection.classList.remove("signin-open");
        signinContainer.style.display = "none";
        showAuthPanel("signin");
        if (signinRequiredMessage) signinRequiredMessage.hidden = true;
        const shopNow = document.getElementById("shop-now");
        if (shopNow) shopNow.setAttribute("aria-expanded", "false");
    }

    const signinClose = document.getElementById("signin-close");
    if (signinClose) signinClose.addEventListener("click", closeSignin);

    const showSignup = document.getElementById("show-signup");
    if (showSignup) {
        showSignup.addEventListener("click", function(event) {
            event.preventDefault();
            showAuthPanel("signup");
        });
    }

    const showSignin = document.getElementById("show-signin");
    if (showSignin) {
        showSignin.addEventListener("click", function(event) {
            event.preventDefault();
            showAuthPanel("signin");
        });
    }

    const shopNow = document.getElementById("shop-now");
    if (shopNow) {
        shopNow.addEventListener("click", function(event) {
            event.preventDefault();
            openSignin(false);
        });
    }

    const viewCollection = document.getElementById("view-collection");
    if (viewCollection) {
        viewCollection.addEventListener("click", function() {
            openSignin(true);
        });
    }

    const collectionSigninLink = document.getElementById("collection-signin-link");
    if (collectionSigninLink) {
        collectionSigninLink.addEventListener("click", function(event) {
            event.preventDefault();
            openSignin(false);
        });
    }

    navLinks.forEach(function(link) {
        link.addEventListener("click", function(event) {
            event.preventDefault();

            const target = link.getAttribute("href");
            infoSections.forEach(function(section) {
                section.style.display = "none";
            });

            if (target === "#home") {
                signinSection.style.display = "flex";
                shoppingIntro.style.display = "block";
                signinContainer.style.display = "none";
                shoppingVisual.style.display = "flex";
                signinSection.classList.remove("signin-open");
                if (signinRequiredMessage) signinRequiredMessage.hidden = true;
                if (shopNow) shopNow.setAttribute("aria-expanded", "false");
            } else {
                signinSection.style.display = "none";
                signinContainer.style.display = "none";
                shoppingIntro.style.display = "none";
                shoppingVisual.style.display = "none";
                signinSection.classList.remove("signin-open");
                if (signinRequiredMessage) signinRequiredMessage.hidden = true;
                if (shopNow) shopNow.setAttribute("aria-expanded", "false");

                const selectedSection = document.querySelector(target);
                if (selectedSection) {
                    selectedSection.style.display = "block";
                }
            }

            navLinks.forEach(function(item) {
                item.classList.remove("active");
                item.removeAttribute("aria-current");
            });

            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        });
    });

    if (window.location.hash === "#signin") openSignin(true);
}

const shopLink = document.getElementById("shop-link");
if (shopLink) {
    shopLink.addEventListener("click", function(event) {
        event.preventDefault();

        document.querySelectorAll(".product-card").forEach(function(card) {
            card.style.display = "";
        });
        const searchMessage = document.getElementById("search-message");
        if (searchMessage) searchMessage.textContent = "";

        const productSections = document.querySelectorAll(".featured-products");
        productSections.forEach(function(section) {
            section.style.display = "block";
        });

        const firstProductSection = document.querySelector(".featured-products");
        if (firstProductSection) {
            firstProductSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });
}
// PRODUCT SEARCH

const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const searchMessage = document.getElementById("search-message");
const searchSuggestions = document.getElementById("search-suggestions");

if (searchInput && searchButton) {
    const productCards = document.querySelectorAll(".product-card");

    function hideSearchSuggestions() {
        if (!searchSuggestions) return;
        searchSuggestions.classList.remove("is-open");
        searchSuggestions.replaceChildren();
    }

    function showSearchSuggestions() {
        if (!searchSuggestions) return;

        const query = searchInput.value.trim().toLowerCase();
        searchSuggestions.replaceChildren();

        if (!query) {
            hideSearchSuggestions();
            return;
        }

        const names = Array.from(productCards)
            .map(function(card) {
                return card.dataset.name || card.querySelector("h3")?.textContent.trim() || "";
            })
            .filter(function(name, index, allNames) {
                return name && name.toLowerCase().includes(query) &&
                    allNames.findIndex(function(item) {
                        return item.toLowerCase() === name.toLowerCase();
                    }) === index;
            })
            .sort(function(first, second) {
                const firstStarts = first.toLowerCase().startsWith(query);
                const secondStarts = second.toLowerCase().startsWith(query);
                return Number(secondStarts) - Number(firstStarts) || first.localeCompare(second);
            })
            .slice(0, 7);

        names.forEach(function(name) {
            const option = document.createElement("button");
            option.type = "button";
            option.role = "option";
            option.textContent = name;
            option.addEventListener("click", function() {
                searchInput.value = name;
                hideSearchSuggestions();
                searchProducts();
            });
            searchSuggestions.appendChild(option);
        });

        searchSuggestions.classList.toggle("is-open", names.length > 0);
    }

    function searchProducts() {
        hideSearchSuggestions();

        const searchValue = searchInput.value.trim().toLowerCase();
        const featuredSections = document.querySelectorAll(".featured-products");

        if (!searchValue) {
            if (searchMessage) {
                searchMessage.textContent = "Enter a product name to search.";
                searchMessage.style.color = "#68736e";
            }
            return;
        }

        let matches = [];

        productCards.forEach(function(card) {
            const productName = (card.dataset.name || card.querySelector("h3")?.textContent || "").toLowerCase();
            const productDescription = (card.dataset.description || "").toLowerCase();
            const isMatch = productName.includes(searchValue) || productDescription.includes(searchValue);

            card.style.display = isMatch ? "block" : "none";
            if (isMatch) matches.push(card);
        });

        featuredSections.forEach(function(section) {
            section.style.display = "none";
        });

        matches.forEach(function(card) {
            let section = card.parentElement;
            while (section && section.tagName !== "MAIN") {
                if (section.matches(".featured-products")) {
                    section.style.display = "block";
                }
                section = section.parentElement;
            }
        });

        if (searchMessage) {
            searchMessage.textContent = matches.length === 0
                ? "Sorry, no products matched that search. Try another product name."
                : matches.length + (matches.length === 1 ? " product found." : " products found.");
            searchMessage.style.color = matches.length === 0 ? "#b42318" : "#287a61";
        }

        if (matches.length > 0) {
            matches[0].scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }

    searchButton.addEventListener("click", searchProducts);
    searchInput.addEventListener("input", function() {
        if (searchMessage) searchMessage.textContent = "";
        showSearchSuggestions();
    });

    searchInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            searchProducts();
        } else if (event.key === "Escape") {
            hideSearchSuggestions();
        }
    });

    document.addEventListener("click", function(event) {
        if (searchSuggestions && !searchSuggestions.contains(event.target) &&
            !searchInput.contains(event.target)) {
            hideSearchSuggestions();
        }
    });
}

const categorySearchToggle = document.getElementById("category-search-toggle");
const shoppingSearchPanel = document.getElementById("shopping-search-panel");

if (categorySearchToggle && shoppingSearchPanel) {
    categorySearchToggle.addEventListener("click", function() {
        const opening = shoppingSearchPanel.hidden;
        shoppingSearchPanel.hidden = !opening;
        categorySearchToggle.setAttribute("aria-expanded", String(opening));

        if (opening && searchInput) {
            searchInput.focus();
        }
    });
}
// SHOP SMARTER TEXT ANIMATION

const typingText = document.getElementById("typing-text");
const typingDescription = document.getElementById("typing-description");

if (typingText && typingDescription) {

    const heading = "SHOP SMARTER";
    const description = "Discover your style. Explore fashion designed for everyday confidence.";

    let index = 0;
    let descriptionIndex = 0;

    function typeHeading() {

        if (index < heading.length) {
            typingText.textContent += heading.charAt(index);
            index++;
            setTimeout(typeHeading, 150);
        } else {
            setTimeout(typeDescription, 300);
        }
    }

    function typeDescription() {

        if (descriptionIndex < description.length) {
            typingDescription.textContent += description.charAt(descriptionIndex);
            descriptionIndex++;
            setTimeout(typeDescription, 45);
        } else {
            setTimeout(function() {
                typingText.textContent = "";
                typingDescription.textContent = "";

                index = 0;
                descriptionIndex = 0;

                typeHeading();
            }, 3000);
        }
    }

    typeHeading();
}

// LANDING PAGE TYPEWRITER
const homeTypingLineOne = document.getElementById("home-typing-line-one");
const homeTypingLineTwo = document.getElementById("home-typing-line-two");
const homeTypingDescription = document.getElementById("home-typing-description");
const homeCollectionLineOne = document.getElementById("home-collection-line-one");
const homeCollectionLineTwo = document.getElementById("home-collection-line-two");

const shopPageHero = document.getElementById("shop-page-hero");
const shopHeroPrevious = document.getElementById("shop-hero-previous");
const shopHeroNext = document.getElementById("shop-hero-next");
const shopHeroCount = document.getElementById("shop-hero-count");
const shopHeroImages = ["images/bckimg/bck1.jpeg", "images/bckimg/bck2.jpg", "images/bckimg/bck3.jpg"];

if (shopPageHero && shopHeroPrevious && shopHeroNext && shopHeroCount) {
    let shopHeroIndex = 0;

    function showShopHeroImage(index) {
        shopHeroIndex = (index + shopHeroImages.length) % shopHeroImages.length;
        shopPageHero.style.setProperty("--shop-hero-image", `url("${shopHeroImages[shopHeroIndex]}")`);
        shopHeroCount.textContent = `${shopHeroIndex + 1} / ${shopHeroImages.length}`;
    }

    shopHeroPrevious.addEventListener("click", function() {
        showShopHeroImage(shopHeroIndex - 1);
    });

    shopHeroNext.addEventListener("click", function() {
        showShopHeroImage(shopHeroIndex + 1);
    });

    showShopHeroImage(shopHeroIndex);
}

// Replace these paths with your own hero background images when you're ready.
const homeBackgroundImages = [
    "images/bckimg/bck1.jpeg",
    "images/bckimg/bck2.jpg",
    "images/bckimg/bck3.jpg"
];
const heroBackgroundPrevious = document.getElementById("hero-background-previous");
const heroBackgroundNext = document.getElementById("hero-background-next");
const heroBackgroundCount = document.getElementById("hero-background-count");

if (shoppingIntro && heroBackgroundPrevious && heroBackgroundNext && heroBackgroundCount) {
    let currentBackgroundIndex = 0;

    function showHeroBackground(index) {
        currentBackgroundIndex = (index + homeBackgroundImages.length) % homeBackgroundImages.length;
        const imagePath = homeBackgroundImages[currentBackgroundIndex];
        shoppingIntro.style.setProperty("--hero-image", `url("${imagePath}")`);
        heroBackgroundCount.textContent = `${currentBackgroundIndex + 1} / ${homeBackgroundImages.length}`;
    }

    heroBackgroundPrevious.addEventListener("click", function() {
        showHeroBackground(currentBackgroundIndex - 1);
    });

    heroBackgroundNext.addEventListener("click", function() {
        showHeroBackground(currentBackgroundIndex + 1);
    });

    showHeroBackground(currentBackgroundIndex);
}

if (homeTypingLineOne && homeTypingLineTwo && homeTypingDescription &&
    homeCollectionLineOne && homeCollectionLineTwo) {
    const lineOne = "Shop Smarter.";
    const lineTwo = "Live Better.";
    const description = "Discover amazing products, great deals and a seamless shopping experience only at GDSON-SHOPPING.";
    const collectionLineOne = "SHOPPING";
    const collectionLineTwo = "COLLECTION";

    function typeInto(element, text, speed, onComplete) {
        let position = 0;

        function typeNextCharacter() {
            element.textContent += text.charAt(position);
            position++;

            if (position < text.length) {
                setTimeout(typeNextCharacter, speed);
            } else if (onComplete) {
                onComplete();
            }
        }

        typeNextCharacter();
    }

    function runLandingTypewriter() {
        homeTypingLineOne.textContent = "";
        homeTypingLineTwo.textContent = "";
        homeTypingDescription.textContent = "";
        homeCollectionLineOne.textContent = "";
        homeCollectionLineTwo.textContent = "";

        typeInto(homeTypingLineOne, lineOne, 105, function() {
            typeInto(homeTypingLineTwo, lineTwo, 105, function() {
                typeInto(homeTypingDescription, description, 28, function() {
                    typeInto(homeCollectionLineOne, collectionLineOne, 95, function() {
                        typeInto(homeCollectionLineTwo, collectionLineTwo, 95, function() {
                            setTimeout(runLandingTypewriter, 3200);
                        });
                    });
                });
            });
        });
    }

    runLandingTypewriter();
}
// ==================================
// GDSON-SHOPPING COMPLETE CART SYSTEM
// ==================================

let cart = [];

// MAIN ELEMENTS
const cartButton = document.getElementById("cart-button");
const cartSection = document.getElementById("cart-section");
const closeCart = document.getElementById("close-cart");
const cartItems = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const siteThemeToggle = document.getElementById("site-theme-toggle");

function applySiteTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = selectedTheme;
    try {
        localStorage.setItem("gdson-theme", selectedTheme);
    } catch (_) {
        // Keep the selected theme for this page even when storage is unavailable.
    }

    if (siteThemeToggle) {
        const nextTheme = selectedTheme === "dark" ? "light" : "dark";
        siteThemeToggle.setAttribute("aria-pressed", String(selectedTheme === "light"));
        siteThemeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
        siteThemeToggle.title = `Switch to ${nextTheme} mode`;
        siteThemeToggle.querySelector(".theme-toggle-icon").textContent = selectedTheme === "dark" ? "☼" : "☾";
    }
}

applySiteTheme(document.documentElement.dataset.theme || "dark");

if (siteThemeToggle) {
    siteThemeToggle.addEventListener("click", function() {
        const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        applySiteTheme(nextTheme);
    });
}

// PRODUCT DETAILS POPUP
const detailsPopup = document.createElement("div");

detailsPopup.id = "product-details-popup";
detailsPopup.style.display = "none";

document.body.appendChild(detailsPopup);

// POPUP STYLING
const popupStyle = document.createElement("style");

popupStyle.textContent = `
#product-details-popup {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.75);
    z-index: 10000;
    display: none;
    opacity: 0;
    justify-content: center;
    align-items: center;
    padding: clamp(8px, 2vw, 24px);
    box-sizing: border-box;
    overflow-y: auto;
    overscroll-behavior: contain;
    transition: opacity 260ms ease;
}

#product-details-popup .details-box {
    background: white;
    color: #222;
    width: min(100%, 580px);
    max-width: 580px;
    max-height: 86vh;
    max-height: min(86dvh, 760px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: clamp(16px, 3vw, 25px);
    border-radius: 12px;
    position: relative;
    box-sizing: border-box;
    opacity: 0;
    transform: translateY(16px) scale(.98);
    transition: opacity 260ms ease, transform 260ms ease;
}

#product-details-popup.active { opacity: 1; }
#product-details-popup.active .details-box {
    opacity: 1;
    transform: translateY(0) scale(1);
}

#product-details-popup .details-main-image {
    display: block;
    width: 100%;
    height: min(38vh, 300px);
    object-fit: contain;
    background: linear-gradient(140deg, #fff1f8, #ebe5fa 60%, #e1f5f1);
    border-radius: 8px;
}

#product-details-popup .details-thumbnails {
    display: flex;
    gap: 9px;
    margin-top: 12px;
    overflow-x: auto;
}

#product-details-popup .details-thumbnail {
    flex: 0 0 70px;
    width: 70px;
    height: 70px;
    padding: 3px;
    border: 2px solid #ded6e2;
    border-radius: 7px;
    background: #fff;
    cursor: pointer;
}

#product-details-popup .details-thumbnail.selected,
#product-details-popup .details-thumbnail:hover,
#product-details-popup .details-thumbnail:focus-visible {
    border-color: #c84479;
}

#product-details-popup .details-thumbnail img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}

#product-details-popup .details-close {
    position: absolute;
    top: 12px;
    right: 15px;
    border: none;
    background: none;
    font-size: 25px;
    cursor: pointer;
}

#product-details-popup .details-quantity {
    display: flex;
    align-items: center;
    gap: 15px;
    margin: 20px 0;
}

#product-details-popup .details-quantity button {
    width: 35px;
    height: 35px;
    border: none;
    background: #222;
    color: white;
    border-radius: 5px;
    cursor: pointer;
    font-size: 20px;
}

#product-details-popup .details-add {
    width: 100%;
    padding: 13px;
    background: #173D32;
    color: white;
    border: 1px solid #173D32;
    border-radius: 8px;
    cursor: pointer;
    font: inherit;
    font-weight: 700;
    transition: background 180ms ease, border-color 180ms ease, transform 180ms ease;
}

#product-details-popup .details-add:hover,
#product-details-popup .details-add:focus-visible {
    border-color: #245b43;
    background: #245b43;
    transform: translateY(-1px);
}

#product-details-popup .details-add.added {
    background: #168a45;
}

#product-details-popup .details-price {
    font-weight: bold;
    color: #173D32;
}

#product-details-popup .details-box {
    border: 1px solid #C5A46D;
    background: #F5F0E6;
    color: #173D32;
}

#product-details-popup .details-main-image {
    background: #E9DFC9;
}

#product-details-popup .details-thumbnail {
    border-color: #E9DFC9;
    background: #fff;
}

#product-details-popup .details-thumbnail.selected,
#product-details-popup .details-thumbnail:hover,
#product-details-popup .details-thumbnail:focus-visible {
    border-color: #C5A46D;
}

#product-details-popup .details-close { color: #173D32; }
#product-details-popup .details-close:hover,
#product-details-popup .details-close:focus-visible { color: #A88950; }

#product-details-popup .details-quantity button {
    background: #173D32;
    color: #fff;
}

html[data-theme="dark"] #product-details-popup .details-box {
    border-color: #52604f;
    background: #202923;
    color: #F5F0E6;
}

html[data-theme="dark"] #product-details-popup .details-box h2,
html[data-theme="dark"] #product-details-popup .details-box h3,
html[data-theme="dark"] #product-details-popup .details-box h4,
html[data-theme="dark"] #product-details-popup .details-box p,
html[data-theme="dark"] #product-details-popup .details-box strong,
html[data-theme="dark"] #product-details-popup .details-box label,
html[data-theme="dark"] #product-details-popup .details-price {
    color: #F5F0E6;
}

html[data-theme="dark"] #product-details-popup .details-price { color: #C5A46D; }
html[data-theme="dark"] #product-details-popup .details-main-image { background:#39372e; }
html[data-theme="dark"] #product-details-popup .details-thumbnail { border-color:#596252; background:#2a332c; }
html[data-theme="dark"] #product-details-popup .details-thumbnail.selected,
html[data-theme="dark"] #product-details-popup .details-thumbnail:hover,
html[data-theme="dark"] #product-details-popup .details-thumbnail:focus-visible { border-color:#C5A46D; }
html[data-theme="dark"] #product-details-popup .details-close { color:#F5F0E6; }
html[data-theme="dark"] #product-details-popup .details-close:hover,
html[data-theme="dark"] #product-details-popup .details-close:focus-visible { color:#C5A46D; }
html[data-theme="dark"] #product-details-popup .details-quantity button { border:1px solid #52715b; background:#245b43; color:#fff; }
html[data-theme="dark"] #product-details-popup .product-reviews { border-color:#52604f; }
html[data-theme="dark"] #product-details-popup #review-rating,
html[data-theme="dark"] #product-details-popup #review-comment { border-color:#596252; background:#171d19; color:#F5F0E6; }
html[data-theme="dark"] #product-details-popup #review-comment::placeholder { color:#b9c3b9; }
html[data-theme="dark"] #product-details-popup .customer-review { background:#2a332c; color:#F5F0E6; }

#product-details-popup #submit-review {
    border:1px solid #173D32;
    border-radius:8px;
    background:#173D32;
    color:#fff;
    font:inherit;
    font-weight:700;
    cursor:pointer;
    transition:background 180ms ease, border-color 180ms ease, transform 180ms ease;
}
#product-details-popup #submit-review:hover,
#product-details-popup #submit-review:focus-visible { border-color:#245b43; background:#245b43; transform:translateY(-1px); }
html[data-theme="dark"] #product-details-popup #submit-review { border-color:#3d7659; background:#245b43; color:#fff; }
html[data-theme="dark"] #product-details-popup #submit-review:hover,
html[data-theme="dark"] #product-details-popup #submit-review:focus-visible { border-color:#568969; background:#356b4f; }

html[data-theme="dark"] #product-details-popup .details-add.added { background:#397a4c; }

html[data-theme="dark"] #product-details-popup .details-box > p,
html[data-theme="dark"] #product-details-popup .details-box > p strong {
    color: #F5F0E6;
}

@media(max-width: 480px) {
    #product-details-popup {
        align-items: center;
        padding: 12px;
    }

    #product-details-popup .details-box {
        width: min(100%, 460px);
        max-height: 82vh;
        max-height: calc(100dvh - 56px);
        margin: auto 0;
        padding: clamp(14px, 3.5vw, 17px);
    }

    #product-details-popup .details-main-image {
        height: clamp(145px, 26vh, 220px);
    }

    #product-details-popup .details-thumbnail {
        flex-basis: 58px;
        width: 58px;
        height: 58px;
    }
}

@media(max-height: 560px) {
    #product-details-popup {
        align-items: flex-start;
    }

    #product-details-popup .details-box {
        max-height: calc(100vh - 24px);
        max-height: calc(100dvh - 24px);
        margin: auto 0;
    }

    #product-details-popup .details-main-image {
        height: min(24vh, 180px);
    }
}
`;

document.head.appendChild(popupStyle);


// ==================================
// PRICE FORMAT
// ==================================

function formatPrice(price) {
    return "\u20A6" + price.toLocaleString("en-NG");
}

function getProductPrice(product) {
    const priceText = (product.dataset.price || "").trim();
    const amount = Number(priceText.replace(/[^\d.]/g, ""));
    const multiplier = /m/i.test(priceText) ? 1000000 : /k/i.test(priceText) ? 1000 : 1;
    return Math.round(amount * multiplier);
}

// Keep the catalogue display in sync with the numeric price used for cart totals.
document.querySelectorAll(".product-card").forEach(function(product) {
    const priceElement = product.querySelector(".product-price");
    if (priceElement) priceElement.textContent = formatPrice(getProductPrice(product));
});


// ==================================
// OPEN VIEW DETAILS
// ==================================

let selectedProduct = null;
let selectedQuantity = 1;
// ==================================
// CUSTOMER REVIEWS SYSTEM
// ==================================

const reviewStorageKey = "gdsonProductReviews";

function getProductReviews() {
    try {
        return JSON.parse(localStorage.getItem(reviewStorageKey)) || {};
    } catch (error) {
        return {};
    }
}

function displayProductReviews() {
    if (!selectedProduct) return;

    const reviewsList = detailsPopup.querySelector("#product-reviews-list");

    if (!reviewsList) return;

    reviewsList.replaceChildren();

    const allReviews = getProductReviews();
    const productReviews = allReviews[selectedProduct.name] || [];

    if (productReviews.length === 0) {
        reviewsList.textContent =
            "No reviews yet. Be the first to review this product!";
        return;
    }

    productReviews.forEach(function(review) {
        const reviewBox = document.createElement("div");
        reviewBox.className = "customer-review";

        const stars = document.createElement("p");
        stars.textContent = "⭐".repeat(review.rating);

        const comment = document.createElement("p");
        comment.textContent = review.comment;

        const customer = document.createElement("small");
        customer.textContent = "Customer";

        reviewBox.append(stars, comment, customer);
        reviewsList.appendChild(reviewBox);
    });
}

// SUBMIT CUSTOMER REVIEW

detailsPopup.addEventListener("click", function(event) {
    const submitButton = event.target.closest("#submit-review");

    if (!submitButton) return;
    if (!selectedProduct) return;

    const ratingInput = detailsPopup.querySelector("#review-rating");
    const commentInput = detailsPopup.querySelector("#review-comment");

    const rating = Number(ratingInput.value);
    const comment = commentInput.value.trim();

    if (!rating || rating < 1 || rating > 5) {
        alert("Please select a rating.");
        return;
    }

    if (!comment) {
        alert("Please write your review.");
        return;
    }

    const allReviews = getProductReviews();

    if (!allReviews[selectedProduct.name]) {
        allReviews[selectedProduct.name] = [];
    }

    allReviews[selectedProduct.name].push({
        rating: rating,
        comment: comment,
        date: new Date().toLocaleDateString()
    });

    try {
        localStorage.setItem(
            reviewStorageKey,
            JSON.stringify(allReviews)
        );
    } catch (error) {
        alert("Unable to save your review. Check your browser storage.");
        return;
    }

    ratingInput.value = "";
    commentInput.value = "";

    displayProductReviews();

    alert("Your review has been submitted successfully!");
});
document.addEventListener("click", function(event) {

    const detailsButton = event.target.closest(".view-details");

    if (!detailsButton) return;

    const product = detailsButton.closest(".product-card");

    if (!product) return;

    const productImages = [
        product.dataset.image1,
        product.dataset.image2,
        product.dataset.image3,
        product.dataset.image4
    ].filter(Boolean);

    selectedProduct = {
        name: product.dataset.name,
        price: getProductPrice(product),
        image: productImages[0],
        images: productImages,
        rating: product.dataset.rating,
        description: product.dataset.description,
        card: product
    };

    const productAlreadyInCart = cart.some(function(item) {
        return item.name === selectedProduct.name;
    });

    selectedQuantity = 1;

    detailsPopup.innerHTML = `
        <div class="details-box">

            <button type="button" class="details-close">
                &times;
            </button>

            <div class="details-gallery">
                <img class="details-main-image" id="details-main-image"
                     src="${selectedProduct.images[0]}" alt="${selectedProduct.name}">
                <div class="details-thumbnails" aria-label="More product images">
                    ${selectedProduct.images.map(function(image, index) {
                        return `<button type="button" class="details-thumbnail${index === 0 ? " selected" : ""}" data-product-image="${image}" aria-label="Show product image ${index + 1}">
                            <img src="${image}" alt="">
                        </button>`;
                    }).join("")}
                </div>
            </div>

            <h2>${selectedProduct.name}</h2>

            <p class="details-price">
                ${formatPrice(selectedProduct.price)}
            </p>

            <p>${selectedProduct.description || ""}</p>

            <p>Rating: ${selectedProduct.rating || "Not available"}/5</p>

            <div class="details-quantity">

                <button type="button" data-details-action="minus">
                    −
                </button>

                <span id="details-quantity">1</span>

                <button type="button" data-details-action="plus">
                    +
                </button>

            </div>

            <p>
                Total:
                <strong id="details-total">
                    ${formatPrice(selectedProduct.price)}
                </strong>
            </p>

            <button type="button" class="details-add${productAlreadyInCart ? " added" : ""}">
                ${productAlreadyInCart ? "✓ Added to Cart" : "Add to Cart"}
            </button>
            <div class="product-reviews">

    <h3>Customer Reviews ⭐</h3>

    <div class="review-form">

        <label for="review-rating">Your Rating</label>

        <select id="review-rating">
            <option value="">Select Rating</option>
            <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
            <option value="4">⭐⭐⭐⭐ Very Good</option>
            <option value="3">⭐⭐⭐ Good</option>
            <option value="2">⭐⭐ Fair</option>
            <option value="1">⭐ Poor</option>
        </select>

        <label for="review-comment">Write Your Review</label>

        <textarea
            id="review-comment"
            placeholder="Share your experience with this product...">
        </textarea>

        <button type="button" id="submit-review">
            Submit Review
        </button>

    </div>

    <div class="reviews-list">
        <h4>What Customers Say</h4>
        <div id="product-reviews-list"></div>
    </div>

</div>

        </div>
    `;
    displayProductReviews();

    detailsPopup.style.display = "flex";
    requestAnimationFrame(function() {
        detailsPopup.classList.add("active");
    });

});


// ==================================
// DETAILS QUANTITY CONTROLS
// ==================================

detailsPopup.addEventListener("click", function(event) {

    const imageButton = event.target.closest("[data-product-image]");
    if (imageButton) {
        const mainImage = detailsPopup.querySelector("#details-main-image");
        if (mainImage) mainImage.src = imageButton.dataset.productImage;
        detailsPopup.querySelectorAll(".details-thumbnail").forEach(function(thumbnail) {
            thumbnail.classList.toggle("selected", thumbnail === imageButton);
        });
        return;
    }

    const button = event.target.closest("[data-details-action]");

    if (!button) return;

    const action = button.dataset.detailsAction;

    if (action === "plus") {
        selectedQuantity++;
    }

    if (action === "minus" && selectedQuantity > 1) {
        selectedQuantity--;
    }

    document.getElementById("details-quantity").textContent =
        selectedQuantity;

    document.getElementById("details-total").textContent =
        formatPrice(selectedProduct.price * selectedQuantity);

});


// ==================================
// CLOSE DETAILS
// ==================================

detailsPopup.addEventListener("click", function(event) {

    if (
        event.target.classList.contains("details-close") ||
        event.target === detailsPopup
    ) {
        closeDetailsPopup();
    }

});

function closeDetailsPopup() {
    if (!detailsPopup.classList.contains("active")) {
        detailsPopup.style.display = "none";
        return;
    }
    detailsPopup.classList.remove("active");
    window.setTimeout(function() {
        if (!detailsPopup.classList.contains("active")) detailsPopup.style.display = "none";
    }, 270);
}

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") closeDetailsPopup();
});


// ==================================
// ADD PRODUCT TO CART
// ==================================

function addProductToCart(product, quantity) {

    const existingProduct = cart.find(
        item => item.name === product.name
    );

    if (existingProduct) {

        existingProduct.quantity += quantity;

    } else {

        cart.push({
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: quantity
        });

    }

    updateCart();
}


// ADD FROM DETAILS POPUP
detailsPopup.addEventListener("click", function(event) {

    const button = event.target.closest(".details-add");

    if (!button) return;
    if (!selectedProduct) return;

    addProductToCart(selectedProduct, selectedQuantity);

    const productCardButton = selectedProduct.card.querySelector(".add-to-cart");
    if (productCardButton) {
        productCardButton.textContent = "✓ Added to Cart";
        productCardButton.classList.add("added");
    }

    button.textContent = "✓ Added to Cart";
    button.classList.add("added");

    // Keep the added message visible.

});


// ADD DIRECTLY FROM PRODUCT CARD
document.addEventListener("click", function(event) {

    const button = event.target.closest(".add-to-cart");

    if (!button) return;

    const product = button.closest(".product-card");

    if (!product) return;

    const productData = {
        name: product.dataset.name,
        price: getProductPrice(product),
        image: product.dataset.image1
    };

    addProductToCart(productData, 1);

    button.textContent = "✓ Added to Cart";
    button.classList.add("added");

});


// ==================================
// UPDATE SHOPPING CART
// ==================================

function updateCart() {

    if (!cartItems || !cartCount || !cartTotal) return;

    cartItems.innerHTML = "";

    let total = 0;
    let itemCount = 0;

    cart.forEach((item, index) => {

        const subtotal = item.price * item.quantity;

        total += subtotal;
        itemCount += item.quantity;

        const cartItem = document.createElement("div");

        cartItem.className = "cart-item";

        cartItem.innerHTML = `
            <img src="${item.image}" alt="${item.name}">

            <div class="cart-item-info">

                <h4>${item.name}</h4>

                <p>${formatPrice(item.price)}</p>

                <div class="quantity-controls">

                    <button type="button"
                        data-cart-action="minus"
                        data-index="${index}">
                        −
                    </button>

                    <span>${item.quantity}</span>

                    <button type="button"
                        data-cart-action="plus"
                        data-index="${index}">
                        +
                    </button>

                </div>

                <p>
                    Subtotal: ${formatPrice(subtotal)}
                </p>

                <button type="button"
                    class="remove-item"
                    data-cart-action="remove"
                    data-index="${index}">
                    Remove
                </button>

            </div>
        `;

        cartItems.appendChild(cartItem);

    });

    cartCount.textContent = itemCount;

    cartTotal.textContent = formatPrice(total);

    if (cart.length === 0) {
        cartItems.textContent = "Your cart is empty.";
    }

}


// ==================================
// CART QUANTITY CONTROLS
// ==================================

if (cartItems) cartItems.addEventListener("click", function(event) {

    const button = event.target.closest("[data-cart-action]");

    if (!button) return;

    const index = Number(button.dataset.index);

    const action = button.dataset.cartAction;

    if (!cart[index]) return;

    if (action === "plus") {
        cart[index].quantity++;
    }

    if (action === "minus") {

        cart[index].quantity--;

        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }

    }

    if (action === "remove") {
        cart.splice(index, 1);
    }

    updateCart();

});


// ==================================
// OPEN CART
// ==================================

if (cartButton && cartSection) cartButton.addEventListener("click", function(event) {

    event.preventDefault();

    detailsPopup.style.display = "none";

    cartSection.classList.add("active");

    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    cartSection.scrollIntoView({ behavior: "auto", block: "start" });
    window.setTimeout(function() {
        document.documentElement.style.scrollBehavior = previousScrollBehavior;
    }, 0);

});


// ==================================
// CLOSE CART
// ==================================

if (closeCart && cartSection) closeCart.addEventListener("click", function() {

    cartSection.classList.remove("active");

});


// INITIAL CART
updateCart();
// CHECKOUT ELEMENTS
const checkoutButton = document.getElementById("checkout-button");
const checkoutSection = document.getElementById("checkout-section");
const closeCheckout = document.getElementById("close-checkout");
const paymentBack = document.getElementById("payment-back");
const paymentOptions = document.getElementById("payment-options");

// CUSTOMER INFORMATION CHECKOUT
const customerInfoStep = document.getElementById("customer-info-step");
const paymentMethodStep = document.getElementById("payment-method-step");

const customerNameInput = document.getElementById("customer-name");
const customerEmailInput = document.getElementById("customer-email");
const deliveryAddressInput = document.getElementById("delivery-address");
const deliveryStateInput = document.getElementById("delivery-state");
const deliveryCityInput = document.getElementById("delivery-city");
const deliveryPhoneInput = document.getElementById("delivery-phone");
const customerFormError = document.getElementById("customer-form-error");

const confirmCustomerDetails = document.getElementById("confirm-customer-details");

const bankOption = document.getElementById("bank-transfer-option");
const giftOption = document.getElementById("gift-card-option");

const bankSection = document.getElementById("bank-transfer-section");
const giftSection = document.getElementById("gift-card-section");

const transferCompleted = document.getElementById("transfer-completed");
const giftCardCode = document.getElementById("gift-card-code");
const redeemCode = document.getElementById("redeem-code");

const notification = document.getElementById("payment-notification");
const closePaymentNotification = document.getElementById("close-payment-notification");
const continueShoppingButton = document.getElementById("continue-shopping");
const paymentSuccessOrderId = document.getElementById("payment-success-order-id");
const paymentSuccessItems = document.getElementById("payment-success-items");
const paymentSuccessTotal = document.getElementById("payment-success-total");
const transferAmount = document.getElementById("transfer-amount");
const giftCardAmount = document.getElementById("gift-card-amount");
const orderNotificationButton = document.getElementById("order-notification-button");
const orderNotificationBadge = document.getElementById("order-notification-badge");
const orderNotificationList = document.getElementById("order-notification-list");
const orderTrackingDialog = document.getElementById("order-notifications-page");
const orderNotificationsView = document.getElementById("order-notifications-view");
const orderTrackingView = document.getElementById("order-tracking-view");
const backToShoppingButton = document.getElementById("back-to-shopping");
const backToNotificationsButton = document.getElementById("back-to-notifications");
const orderNotificationReadStorageKey = "gdsonOrderNotificationReadIds";

function getSavedOrderNotifications() {
    try {
        const stored = JSON.parse(localStorage.getItem("gdsonOrders") || "[]");
        return Array.isArray(stored) ? stored.filter(function(order) { return order && order.orderID; }) : [];
    } catch (error) {
        console.warn("Could not load saved order notifications:", error);
        return [];
    }
}

function getReadOrderNotificationIds(orders) {
    try {
        const stored = localStorage.getItem(orderNotificationReadStorageKey);
        if (stored !== null) {
            const parsed = JSON.parse(stored);
            return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
        }

        // Treat orders from before read tracking existed as already viewed.
        const initialReadIds = orders.map(function(order) { return String(order.orderID); });
        localStorage.setItem(orderNotificationReadStorageKey, JSON.stringify(initialReadIds));
        return new Set(initialReadIds);
    } catch (error) {
        console.warn("Could not load order notification read state:", error);
        return new Set(orders.map(function(order) { return String(order.orderID); }));
    }
}

function saveReadOrderNotificationIds(readIds) {
    try {
        localStorage.setItem(orderNotificationReadStorageKey, JSON.stringify(Array.from(readIds)));
    } catch (error) {
        console.warn("Could not save order notification read state:", error);
    }
}

function updateOrderNotificationBadge() {
    if (!orderNotificationBadge) return;
    const orders = getSavedOrderNotifications();
    const readIds = getReadOrderNotificationIds(orders);
    const unreadCount = orders.reduce(function(count, order) {
        return count + (readIds.has(String(order.orderID)) ? 0 : 1);
    }, 0);
    orderNotificationBadge.textContent = String(unreadCount);
    orderNotificationBadge.hidden = unreadCount === 0;
}

function markOrderNotificationsRead() {
    const orders = getSavedOrderNotifications();
    const readIds = getReadOrderNotificationIds(orders);
    orders.forEach(function(order) { readIds.add(String(order.orderID)); });
    saveReadOrderNotificationIds(readIds);
    updateOrderNotificationBadge();
}

function markOrderNotificationUnread(orderId) {
    if (!orderId) return;
    const orders = getSavedOrderNotifications();
    const readIds = getReadOrderNotificationIds(orders);
    readIds.delete(String(orderId));
    saveReadOrderNotificationIds(readIds);
    updateOrderNotificationBadge();
}

function renderOrderNotifications() {
    updateOrderNotificationBadge();
    if (!orderNotificationList) return;
    const orders = getSavedOrderNotifications();

    orderNotificationList.replaceChildren();
    if (!orders.length) {
        const empty = document.createElement("p");
        empty.className = "order-notification-empty";
        empty.textContent = "No notifications yet.";
        orderNotificationList.appendChild(empty);
        return;
    }

    orders.forEach(function(order) {
        if (!order || !order.orderID) return;
        const item = document.createElement("article");
        item.className = "order-notification-item";
        const message = document.createElement("p");
        message.textContent = "Your order has been received successfully.";
        const orderId = document.createElement("small");
        orderId.textContent = "Order ID: " + order.orderID;
        const track = document.createElement("button");
        track.type = "button";
        track.className = "order-track-action";
        track.dataset.trackOrder = order.orderID;
        track.textContent = "Track order";
        item.append(message, orderId, track);
        orderNotificationList.appendChild(item);
    });
}

function openOrderTracking(orderId) {
    if (notification) {
        notification.hidden = true;
        notification.style.display = "none";
    }
    if (orderTrackingDialog) orderTrackingDialog.hidden = false;
    if (orderNotificationsView) orderNotificationsView.hidden = true;
    if (orderTrackingView) orderTrackingView.hidden = false;
    if (orderId && orderTrackingInput) orderTrackingInput.value = orderId;
    if (orderTrackingInput) orderTrackingInput.focus();
}

function closeOrderTracking() {
    if (orderTrackingDialog) orderTrackingDialog.hidden = true;
    document.body.classList.remove("order-notifications-open");
    if (orderNotificationButton) {
        orderNotificationButton.setAttribute("aria-expanded", "false");
        orderNotificationButton.focus();
    }
}

if (orderNotificationButton && orderTrackingDialog) {
    orderNotificationButton.addEventListener("click", function() {
        renderOrderNotifications();
        markOrderNotificationsRead();
        orderTrackingDialog.hidden = false;
        document.body.classList.add("order-notifications-open");
        if (orderNotificationsView) orderNotificationsView.hidden = false;
        if (orderTrackingView) orderTrackingView.hidden = true;
        orderNotificationButton.setAttribute("aria-expanded", "true");
        if (backToShoppingButton) backToShoppingButton.focus();
    });
}
if (orderNotificationList) {
    orderNotificationList.addEventListener("click", function(event) {
        const trackButton = event.target.closest("[data-track-order]");
        if (trackButton) openOrderTracking(trackButton.dataset.trackOrder);
    });
}

if (backToShoppingButton) backToShoppingButton.addEventListener("click", closeOrderTracking);
if (backToNotificationsButton) backToNotificationsButton.addEventListener("click", function() {
    if (orderTrackingView) orderTrackingView.hidden = true;
    if (orderNotificationsView) orderNotificationsView.hidden = false;
    renderOrderNotifications();
});
renderOrderNotifications();

window.addEventListener("storage", function(event) {
    if (event.key === "gdsonOrders" || event.key === orderNotificationReadStorageKey) {
        renderOrderNotifications();
    }
});

if (checkoutButton && checkoutSection && closeCheckout && paymentBack && paymentOptions &&
    customerInfoStep && paymentMethodStep && customerNameInput && customerEmailInput &&
    deliveryAddressInput && deliveryStateInput && deliveryCityInput && deliveryPhoneInput &&
    customerFormError && confirmCustomerDetails && bankOption && giftOption && bankSection && giftSection && transferCompleted &&
    giftCardCode && redeemCode && notification && closePaymentNotification && continueShoppingButton &&
    paymentSuccessOrderId && paymentSuccessItems && paymentSuccessTotal &&
    transferAmount && giftCardAmount) {

    function returnToPaymentOptions() {
        bankSection.style.display = "none";
        giftSection.style.display = "none";
        paymentOptions.style.display = "flex";
        paymentMethodStep.hidden = false;
        paymentBack.hidden = true;
        bankOption.style.display = "";
        giftOption.style.display = "";
        bankOption.classList.remove("active");
        giftOption.classList.remove("active");
        checkoutSection.querySelector(".checkout-container").classList.remove("is-payment-detail");
    }

    function showPaymentDetail(section, selectedOption, otherOption) {
        paymentOptions.style.display = "none";
        paymentBack.hidden = false;
        paymentMethodStep.hidden = true;
        selectedOption.style.display = "none";
        otherOption.style.display = "none";
        section.style.display = "block";
        selectedOption.classList.add("active");
        otherOption.classList.remove("active");
        checkoutSection.querySelector(".checkout-container").classList.add("is-payment-detail");
    }

    function returnToCustomerInformation() {
        bankSection.style.display = "none";
        giftSection.style.display = "none";
        paymentMethodStep.hidden = true;
        customerInfoStep.hidden = false;
        paymentOptions.style.display = "flex";
        paymentBack.hidden = true;
        bankOption.style.display = "";
        giftOption.style.display = "";
        bankOption.classList.remove("active");
        giftOption.classList.remove("active");
        checkoutSection.querySelector(".checkout-container").classList.remove("is-payment-detail");
    }

    function closePaymentPopup() {
        checkoutSection.style.display = "none";
        returnToPaymentOptions();
    }

    // OPEN CHECKOUT: start with the two choices only.
    checkoutButton.addEventListener("click", function() {
        checkoutSection.style.display = "flex";
        customerInfoStep.hidden = false;
        paymentMethodStep.hidden = true;
        customerFormError.hidden = true;
        customerFormError.textContent = "";
        const cartTotalElement = document.getElementById("cart-total");
        if (cartTotalElement) {
            transferAmount.textContent = cartTotalElement.textContent;
            giftCardAmount.textContent = cartTotalElement.textContent;
        }
        returnToCustomerInformation();
    });

    closeCheckout.addEventListener("click", closePaymentPopup);

    checkoutSection.addEventListener("click", function(event) {
        if (event.target === checkoutSection) closePaymentPopup();
    });

    paymentBack.addEventListener("click", returnToPaymentOptions);

    confirmCustomerDetails.addEventListener("click", function() {
        const customerName = customerNameInput.value.trim();
        const customerEmail = customerEmailInput.value.trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!customerName) {
            customerFormError.textContent = "Please enter your full name.";
            customerFormError.hidden = false;
            customerNameInput.focus();
            return;
        }

        if (!customerEmail) {
            customerFormError.textContent = "Please enter your email address.";
            customerFormError.hidden = false;
            customerEmailInput.focus();
            return;
        }

        if (!emailPattern.test(customerEmail)) {
            customerFormError.textContent = "Please enter a valid email address.";
            customerFormError.hidden = false;
            customerEmailInput.focus();
            return;
        }

        const requiredDeliveryFields = [
            [deliveryAddressInput, "Please enter your street address."],
            [deliveryStateInput, "Please select your state."],
            [deliveryCityInput, "Please enter your city."],
            [deliveryPhoneInput, "Please enter a contact phone number."]
        ];
        for (const [field, message] of requiredDeliveryFields) {
            if (!field.value.trim()) {
                customerFormError.textContent = message;
                customerFormError.hidden = false;
                field.focus();
                return;
            }
        }
        if (!deliveryPhoneInput.checkValidity()) {
            customerFormError.textContent = "Please enter a valid contact phone number.";
            customerFormError.hidden = false;
            deliveryPhoneInput.focus();
            return;
        }

        customerFormError.hidden = true;
        customerFormError.textContent = "";
        customerInfoStep.hidden = true;
        paymentMethodStep.hidden = false;
        returnToPaymentOptions();
    });

    customerNameInput.addEventListener("input", function() {
        customerFormError.hidden = true;
        customerFormError.textContent = "";
    });
    customerEmailInput.addEventListener("input", function() {
        customerFormError.hidden = true;
        customerFormError.textContent = "";
    });
    [deliveryAddressInput, deliveryStateInput, deliveryCityInput, deliveryPhoneInput].forEach(function(field) {
        field.addEventListener("input", function() {
            customerFormError.hidden = true;
            customerFormError.textContent = "";
        });
        field.addEventListener("change", function() {
            customerFormError.hidden = true;
            customerFormError.textContent = "";
        });
    });

    bankOption.addEventListener("click", function() {
        showPaymentDetail(bankSection, bankOption, giftOption);
    });

    giftOption.addEventListener("click", function() {
        showPaymentDetail(giftSection, giftOption, bankOption);
    });

    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape" && !notification.hidden) {
            closeOrderConfirmation();
            return;
        }
        if (event.key === "Escape" && orderTrackingDialog && !orderTrackingDialog.hidden) {
            closeOrderTracking();
            return;
        }
        if (event.key === "Escape" && checkoutSection.style.display === "flex") {
            closePaymentPopup();
        }
    });

    function showOrderConfirmation(order) {
        paymentSuccessOrderId.textContent = order.orderID;
        const paymentStatus = document.getElementById("payment-success-payment-status");
        if (paymentStatus) paymentStatus.textContent = order.paymentStatus || "Pending verification";
        const deliveryStatus = document.getElementById("payment-success-delivery-status");
        if (deliveryStatus) watchCustomerOrderStatus(order.orderID, deliveryStatus);
        if (orderTrackingInput) orderTrackingInput.value = order.orderID;
        markOrderNotificationUnread(order.orderID);
        renderOrderNotifications();
        paymentSuccessTotal.textContent = formatPrice(order.total);
        paymentSuccessItems.replaceChildren();

        order.items.forEach(function(item) {
            const row = document.createElement("div");
            row.className = "payment-success-item";

            const name = document.createElement("span");
            name.textContent = item.name;

            const subtotal = document.createElement("strong");
            subtotal.textContent = formatPrice(item.subtotal);

            row.append(name, subtotal);
            paymentSuccessItems.appendChild(row);
        });

        notification.hidden = false;
        notification.style.display = "flex";
        closePaymentNotification.focus();
    }

    function closeOrderConfirmation() {
        notification.hidden = true;
        notification.style.display = "none";
    }

    closePaymentNotification.addEventListener("click", closeOrderConfirmation);
    continueShoppingButton.addEventListener("click", function() {
        closeOrderConfirmation();
        const catalogue = document.getElementById("wristwatches");
        if (catalogue) catalogue.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    notification.addEventListener("click", function(event) {
        if (event.target === notification) closeOrderConfirmation();
    });

    transferCompleted.addEventListener("click", async function() {
        transferCompleted.disabled = true;
        try {
            const order = await createCustomerOrder("Bank Transfer");
            if (!order) return;
            cart = [];
            updateCart();
            closePaymentPopup();
            showOrderConfirmation(order);
        } finally {
            transferCompleted.disabled = false;
        }
    });

    giftCardCode.addEventListener("input", function() {
        giftCardCode.value = giftCardCode.value
            .replace(/[^a-z0-9]/gi, "")
            .slice(0, 6)
            .toUpperCase();
    });

    redeemCode.addEventListener("click", async function() {
        redeemCode.disabled = true;
        try {
            const code = giftCardCode.value.trim();
            if (!/^[A-Z0-9]{6}$/.test(code)) {
                alert("Please enter a valid 6-character gift card code using letters and numbers.");
                return;
            }

            const order = await createCustomerOrder("Gift Card");
            if (!order) return;
            cart = [];
            updateCart();
            closePaymentPopup();
            showOrderConfirmation(order);
            giftCardCode.value = "";
        } finally {
            redeemCode.disabled = false;
        }
    });
}

// PRODUCT SORTING AND FILTERING

const categoryFilter = document.getElementById("category-filter");
const priceSort = document.getElementById("price-sort");
const ratingFilter = document.getElementById("rating-filter");
const resetFilters = document.getElementById("reset-filters");

const catalogueCards = Array.from(document.querySelectorAll(".product-card"));

// Remember the original product order
catalogueCards.forEach(function(card, index) {
    card.dataset.originalOrder = index;
});

function applyCatalogueFilters() {

    const currentCatalogueCards = Array.from(
        document.querySelectorAll(".product-card")
    );

    const selectedCategory = categoryFilter.value;
    const selectedPrice = priceSort.value;
    const selectedRating = ratingFilter.value;
    const searchValue = searchInput ? searchInput.value.trim().toLowerCase() : "";

    // Sort products inside their existing product containers
    const productContainers = document.querySelectorAll(
        ".product-container, .fashion-featured-grid"
    );

    productContainers.forEach(function(container) {

        const cards = Array.from(container.querySelectorAll(":scope > .product-card"));

        cards.sort(function(first, second) {

            if (selectedPrice === "low-high") {
                return Number(first.dataset.price.replace(/\D/g, "")) -
                       Number(second.dataset.price.replace(/\D/g, ""));
            }

            if (selectedPrice === "high-low") {
                return Number(second.dataset.price.replace(/\D/g, "")) -
                       Number(first.dataset.price.replace(/\D/g, ""));
            }

            return Number(first.dataset.originalOrder) -
                   Number(second.dataset.originalOrder);
        });

        cards.forEach(function(card) {
            container.appendChild(card);
        });
    });

    // Apply category, rating and search filters
    currentCatalogueCards.forEach(function(card) {

        const section = card.closest(".featured-products");

        const productName = (
            card.dataset.name ||
            card.querySelector("h3")?.textContent ||
            ""
        ).toLowerCase();

        const description = (card.dataset.description || "").toLowerCase();

        const productRating = Number(card.dataset.rating || 0);

        const categoryMatches =
            selectedCategory === "all" ||
            (section && section.id === selectedCategory);

        const ratingMatches =
            selectedRating === "all" ||
            productRating >= Number(selectedRating);

        const searchMatches =
            !searchValue ||
            productName.includes(searchValue) ||
            description.includes(searchValue);

        card.style.display =
            categoryMatches && ratingMatches && searchMatches ? "" : "none";
    });

    // Hide categories that have no matching products
    document.querySelectorAll(".featured-products").forEach(function(section) {

        const visibleCards = section.querySelectorAll(
            ".product-card:not([style*='display: none'])"
        );

        section.style.display = visibleCards.length > 0 ? "block" : "none";
    });
}

// Run filters when a selection changes
if (categoryFilter) {
    categoryFilter.addEventListener("change", applyCatalogueFilters);
}

if (priceSort) {
    priceSort.addEventListener("change", applyCatalogueFilters);
}

if (ratingFilter) {
    ratingFilter.addEventListener("change", applyCatalogueFilters);
}

// Reset all filters
if (resetFilters) {
    resetFilters.addEventListener("click", function() {

        categoryFilter.value = "all";
        priceSort.value = "default";
        ratingFilter.value = "all";

        if (searchInput) {
            searchInput.value = "";
        }

        if (searchMessage) {
            searchMessage.textContent = "";
        }

        const searchSuggestions = document.getElementById("search-suggestions");

        if (searchSuggestions) {
            searchSuggestions.classList.remove("is-open");
            searchSuggestions.replaceChildren();
        }

        applyCatalogueFilters();
    });
}

// Keep sorting and filtering compatible with existing search
if (searchButton) {
    searchButton.addEventListener("click", applyCatalogueFilters);
}

if (searchInput) {
    searchInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            applyCatalogueFilters();
        }
    });
}
// ==================================
// SAVE PRODUCT CATALOGUE FOR ADMIN
// ==================================

// SAVE STATIC PRODUCTS AND PRESERVE ADMIN PRODUCTS
function saveProductCatalogueForAdmin() {

    const staticCards = document.querySelectorAll(
        ".product-card:not(.admin-added-product)"
    );

    let productOverrides = {};
    try {
        productOverrides = JSON.parse(localStorage.getItem("gdsonProductOverrides")) || {};
    } catch (error) {
        productOverrides = {};
    }

    const staticProducts = Array.from(staticCards).map(function(card) {

        let section = card.closest(".featured-products");
        const originalName = card.dataset.originalName || card.dataset.name ||
            card.querySelector("h3")?.textContent.trim() || "Product";
        const catalogId = card.dataset.catalogId ||
            ((section ? section.id : "uncategorized") + "::" + originalName.toLowerCase());
        card.dataset.originalName = originalName;
        card.dataset.catalogId = catalogId;

        const images = [
            card.dataset.image1,
            card.dataset.image2,
            card.dataset.image3,
            card.dataset.image4
        ].filter(Boolean);

        const product = {
            catalogId: catalogId,
            name: originalName,
            price: Number(
                (card.dataset.price || "").replace(/[^\d.]/g, "")
            ),

            image: images[0] || "",

            images: images,

            rating: Number(card.dataset.rating || 0),

            category: section ? section.id : "uncategorized",

            description: card.dataset.description || ""
        };

        Object.assign(product, productOverrides[catalogId] || {});

        if (product.deleted) {
            card.remove();
            return null;
        }

        card.dataset.name = product.name;
        card.dataset.price = formatPrice(Number(product.price) || 0);
        card.dataset.description = product.description || "";
        for (let i = 1; i <= 4; i++) {
            if (product.images && product.images[i - 1]) {
                card.dataset["image" + i] = product.images[i - 1];
            } else {
                delete card.dataset["image" + i];
            }
        }

        const title = card.querySelector(".product-info h3");
        const price = card.querySelector(".product-price");
        const image = card.querySelector(".main-image");
        if (title) title.textContent = product.name;
        if (price) price.textContent = formatPrice(Number(product.price) || 0);
        if (image && product.images && product.images[0]) {
            image.src = product.images[0];
            image.alt = product.name;
        }

        const categoryContainers = {
            wristwatches: "wristwatches",
            accessories: "accessories",
            appliances: "appliances",
            electronics: "electronics",
            fashion: "fashion"
        };
        const destination = document.getElementById(categoryContainers[product.category]);
        const destinationContainer = destination && destination.querySelector(".product-container");
        if (destinationContainer && !destinationContainer.contains(card)) {
            destinationContainer.appendChild(card);
        }

        return product;
    }).filter(Boolean);

    // Keep products created through Admin
    let savedProducts = [];

    try {
        savedProducts = JSON.parse(
            localStorage.getItem("gdsonProducts")
        ) || [];
    } catch (error) {
        console.error("Could not read saved products:", error);
    }

    const remoteCatalogueIsReady = Array.isArray(window.gdsonRemoteProducts);
    const adminProducts = remoteCatalogueIsReady
        ? window.gdsonRemoteProducts
        : savedProducts.filter(function(product) {
            return product.source === "admin";
        });

    const allProducts = remoteCatalogueIsReady
        ? staticProducts
        : [...staticProducts, ...adminProducts];

    try {
        localStorage.setItem(
            "gdsonProducts",
            JSON.stringify(allProducts)
        );
    } catch (error) {
        console.error("Unable to save catalogue:", error);
    }

    displayAdminProductsOnShoppingPage(adminProducts);
}


// DISPLAY ADMIN PRODUCTS IN SHOPPING CATEGORIES
function displayAdminProductsOnShoppingPage(products) {

    // Remove previously displayed Admin products
    document.querySelectorAll(".admin-added-product").forEach(function(card) {
        card.remove();
    });

    const categoryMap = {
        wristwatches: "wristwatches",
        accessories: "accessories",
        appliances: "appliances",
        electronics: "electronics",
        fashion: "fashion"
    };

    products.forEach(function(product) {

        const category = String(product.category || "")
            .toLowerCase()
            .replace(/\s+/g, "");

        const sectionId = categoryMap[category];

        if (!sectionId) return;

        const section = document.getElementById(sectionId);

        if (!section) return;

        const container = section.querySelector(".product-container");

        if (!container) return;

        const images = product.images ||
            (product.image ? [product.image] : []);

        if (images.length === 0) return;

        const price = Number(
            String(product.price).replace(/[^\d.]/g, "")
        );

        // Create product card
        const card = document.createElement("div");

        card.classList.add("product-card", "admin-added-product");

        card.dataset.name = product.name;
        card.dataset.price = String(price);
        card.dataset.rating = product.rating || 0;
        card.dataset.description = product.description || "";
        card.dataset.originalOrder = String(
            document.querySelectorAll(".product-card").length
        );

        images.slice(0, 4).forEach(function(image, index) {
            card.dataset["image" + (index + 1)] = image;
        });

        // Product image
        const imageWrapper = document.createElement("div");
        imageWrapper.classList.add("product-image");

        const mainImage = document.createElement("img");
        mainImage.src = images[0];
        mainImage.alt = product.name;
        mainImage.classList.add("main-image");

        imageWrapper.appendChild(mainImage);

        // Product information
        const info = document.createElement("div");
        info.classList.add("product-info");

        const name = document.createElement("h3");
        name.textContent = product.name;

        const productPrice = document.createElement("p");
        productPrice.classList.add("product-price");
        productPrice.textContent = formatPrice(price);

        const detailsButton = document.createElement("button");
        detailsButton.type = "button";
        detailsButton.classList.add("view-details");
        detailsButton.textContent = "View Details";

        const cartButton = document.createElement("button");
        cartButton.type = "button";
        cartButton.classList.add("add-to-cart");
        cartButton.textContent = "Add to Cart";

        info.appendChild(name);
        info.appendChild(productPrice);
        info.appendChild(detailsButton);
        info.appendChild(cartButton);

        card.appendChild(imageWrapper);
        card.appendChild(info);

        // Add to the correct category
        container.appendChild(card);

    });
}


// RUN CATALOGUE CONNECTION
saveProductCatalogueForAdmin();

if (window.gdsonProductCloudReady) {
    window.gdsonProductCloudReady.then(function(productCloud) {
        productCloud.subscribe(function(products) {
            const adminProducts = products.filter(function(product) {
                return product.source === "admin" && !product.deleted;
            });
            const overrides = products.filter(function(product) {
                return product.source === "catalogOverride" && product.catalogId;
            });

            if (products.length > 0) {
                window.gdsonRemoteProducts = adminProducts;
                const overrideMap = {};
                overrides.forEach(function(product) {
                    const copy = Object.assign({}, product);
                    delete copy.firestoreId;
                    delete copy.updatedAt;
                    overrideMap[product.catalogId] = copy;
                });
                try {
                    localStorage.setItem("gdsonProductOverrides", JSON.stringify(overrideMap));
                } catch (error) {
                    console.warn("Could not cache product overrides locally:", error);
                }
                saveProductCatalogueForAdmin();
            }
        }, function(error) {
            console.error("Could not sync the product catalogue:", error);
        });
    }).catch(function(error) {
        console.error("Firebase product catalogue is unavailable:", error);
    });
}

window.addEventListener("storage", function(event) {
    if (event.key === "gdsonProductOverrides") {
        saveProductCatalogueForAdmin();
        return;
    }

    if (event.key === "gdsonProducts") {
        try {
            let adminProducts = window.gdsonRemoteProducts;
            if (!Array.isArray(adminProducts)) {
                const savedProducts = JSON.parse(event.newValue || "[]");
                adminProducts = Array.isArray(savedProducts)
                    ? savedProducts.filter(function(product) {
                        return product.source === "admin";
                    })
                    : [];
            }
            displayAdminProductsOnShoppingPage(adminProducts);
        } catch (error) {
            console.error("Could not refresh saved products:", error);
        }
    }
});


// ==========================================
// GDSON-SHOPPING ORDER MANAGEMENT
// ==========================================

const orderStorageKey = "gdsonOrders";

function createSecureOrderId() {
    if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
        throw new Error("Secure order ID generation is not available in this browser.");
    }
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return "GDS-" + Array.from(bytes).map(function(byte) {
        return byte.toString(16).padStart(2, "0");
    }).join("");
}

let activeOrderStatusUnsubscribe = null;

function watchCustomerOrderStatus(orderID, output) {
    if (!output) return;
    if (activeOrderStatusUnsubscribe) activeOrderStatusUnsubscribe();
    output.textContent = "Checking order status…";
    window.gdsonOrderCloudReady.then(function(orderCloud) {
        activeOrderStatusUnsubscribe = orderCloud.subscribeOrderStatus(orderID, function(status) {
            output.textContent = status
                ? (output.id === "payment-success-delivery-status" ? status : "Delivery status: " + status)
                : "No order was found for that ID. Check the ID and try again.";
            output.dataset.state = status ? "available" : "missing";
        }, function(error) {
            output.textContent = error.message || "Order status could not be loaded.";
            output.dataset.state = "error";
        });
    }).catch(function(error) {
        console.error("Could not connect to order tracking:", error);
        output.textContent = "Order tracking is unavailable. Check your connection and try again.";
        output.dataset.state = "error";
    });
}

const orderTrackingForm = document.getElementById("order-tracking-form");
const orderTrackingInput = document.getElementById("order-tracking-id");
const orderTrackingStatus = document.getElementById("order-tracking-status");
if (orderTrackingForm && orderTrackingInput && orderTrackingStatus) {
    orderTrackingForm.addEventListener("submit", function(event) {
        event.preventDefault();
        watchCustomerOrderStatus(orderTrackingInput.value.trim(), orderTrackingStatus);
    });
    try {
        const lastOrderId = localStorage.getItem("gdsonLastOrderId");
        if (lastOrderId) orderTrackingInput.value = lastOrderId;
    } catch (error) {
        // Tracking remains available if browser storage is disabled.
    }
}

async function createCustomerOrder(paymentMethod) {

    if (!cart || cart.length === 0) {
        alert("Your cart is empty. Please add products before checkout.");
        return null;
    }

    // Get customer information
    const customerName = document.getElementById("customer-name").value.trim();
    const customerEmail = document.getElementById("customer-email").value.trim();
    const deliveryAddress = document.getElementById("delivery-address").value.trim();
    const deliveryState = document.getElementById("delivery-state").value.trim();
    const deliveryCity = document.getElementById("delivery-city").value.trim();
    const deliveryPhone = document.getElementById("delivery-phone").value.trim();

    if (!customerName || !customerEmail || !deliveryAddress || !deliveryState || !deliveryCity || !deliveryPhone) {
        alert("Please complete your name, email, and delivery address before continuing.");
        return null;
    }

    // Check email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(customerEmail)) {
        alert("Please enter a valid email address.");
        return null;
    }

    let orders = [];

    try {
        orders = JSON.parse(localStorage.getItem(orderStorageKey)) || [];
    } catch (error) {
        orders = [];
    }

    const orderItems = cart.map(function(item) {

        const price = typeof item.price === "number"
            ? item.price
            : Number(String(item.price).replace(/[^\d.-]/g, ""));

        return {
            name: item.name,
            price: price,
            quantity: item.quantity,
            subtotal: price * item.quantity
        };

    });

    const total = orderItems.reduce(function(sum, item) {
        return sum + item.subtotal;
    }, 0);

    let orderID;
    try {
        orderID = createSecureOrderId();
    } catch (error) {
        alert(error.message);
        return null;
    }

    const order = {

        orderID: orderID,

        date: new Date().toLocaleString(),

        customer: customerName,

        customerName: customerName,

        customerEmail: customerEmail,

        deliveryAddress: {
            street: deliveryAddress,
            state: deliveryState,
            city: deliveryCity,
            phone: deliveryPhone
        },

        items: orderItems,

        total: total,

        paymentMethod: paymentMethod,

        paymentStatus: "Pending verification",

        status: "Pending"

    };

    try {
        const orderCloud = await window.gdsonOrderCloudReady;
        const savedOrder = await orderCloud.createCustomerOrder(order);
        orders.unshift(savedOrder);
        try {
            localStorage.setItem(orderStorageKey, JSON.stringify(orders));
            localStorage.setItem("gdsonLastOrderId", orderID);
        } catch (storageError) {
            console.warn("Order saved to Firebase, but local browser storage could not be updated.", storageError);
        }
        return savedOrder;

    } catch (error) {

        console.error("Unable to save order:", error);
        alert("Unable to save your order to Firebase. Please check your connection and try again.");

        return null;
    }
}
