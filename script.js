/* =====================================
   NEXCHANGE - JAVASCRIPT
   Currency Converter Application
===================================== */


// 1. GET HTML ELEMENTS

const amountInput = document.getElementById("amount");

const fromCurrency = document.getElementById("fromCurrency");
const toCurrency = document.getElementById("toCurrency");

const convertButton = document.getElementById("convertButton");
const swapButton = document.getElementById("swapButton");

const result = document.getElementById("result");
const resultCurrency = document.getElementById("resultCurrency");
const exchangeRate = document.getElementById("exchangeRate");

const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistory");


// 2. API CONFIGURATION

const API_URL = "https://open.er-api.com/v6/latest/";


// 3. FORMAT NUMBERS

function formatNumber(number) {

    return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4
    }).format(number);

}


// 4. CONVERT CURRENCY

async function convertCurrency() {

    const amount = Number(amountInput.value);

    const from = fromCurrency.value;
    const to = toCurrency.value;

    // Validate amount

    if (!Number.isFinite(amount) || amount <= 0) {

        result.textContent = "Invalid amount";
        exchangeRate.textContent = "Please enter a valid amount.";

        return;

    }

    // Validate currencies

    if (!from || !to) {

        result.textContent = "--.--";
        exchangeRate.textContent = "Please select valid currencies.";

        return;

    }

    // Same currency

    if (from === to) {

        result.textContent = formatNumber(amount);
        resultCurrency.textContent = to;

        exchangeRate.textContent = "1 " + from + " = 1 " + to;

        saveConversion(amount, from, to, amount);

        return;

    }

    // Loading state

    convertButton.disabled = true;
    convertButton.textContent = "Converting...";

    try {

        // Fetch exchange rates

        const response = await fetch(API_URL + from);

        if (!response.ok) {

            throw new Error("Network error");

        }

        const data = await response.json();

        if (data.result !== "success") {

            throw new Error("API error");

        }

        // Get exchange rate

        const rate = data.rates ? data.rates[to] : undefined;

        if (typeof rate !== "number" ||
            !Number.isFinite(rate) ||
            rate <= 0) {

            console.error("Unsupported currency:", {
                fromCurrency: from,
                toCurrency: to,
                availableCurrencies: Object.keys(data.rates || {})
            });

            throw new Error("Currency not supported: " + to);

        }

        // Calculate result

        const convertedAmount = amount * rate;

        // Display result

        result.textContent = formatNumber(convertedAmount);

        resultCurrency.textContent = to;

        exchangeRate.textContent =
            "1 " + from + " = " + formatNumber(rate) + " " + to
            + " | Updated: " +
            (data.time_last_update_utc || "Latest rates").slice(0, 16);

        // Save conversion

        saveConversion(amount, from, to, convertedAmount);

    }

    catch (error) {

        console.error("Conversion error:", error);

        result.textContent = "--.--";

        exchangeRate.textContent =
            "Rate unavailable: " + from + " → " + to;

    }

    finally {

        convertButton.disabled = false;
        convertButton.textContent = "Convert Currency →";

    }

}


// 5. RESTORE ORIGINAL CURRENCY OPTIONS

function restoreCurrencyOptions(selectElement) {

    if (!selectElement.originalOptions) return;

    selectElement.replaceChildren(
        ...selectElement.originalOptions.map(
            option => option.cloneNode(true)
        )
    );

}


// 6. SWAP CURRENCIES - FIXED

function swapCurrencies() {

    const fromSearch = document.getElementById("fromSearch");
    const toSearch = document.getElementById("toSearch");

    // IMPORTANT: Save selected currencies BEFORE restoring options

    const oldFrom = fromCurrency.value;
    const oldTo = toCurrency.value;

    // Check valid selections

    if (!oldFrom || !oldTo) {

        exchangeRate.textContent =
            "Please select two valid currencies.";

        return;

    }

    // Clear search fields

    fromSearch.value = "";
    toSearch.value = "";

    // Restore all original options

    restoreCurrencyOptions(fromCurrency);
    restoreCurrencyOptions(toCurrency);

    // Swap selected currencies

    fromCurrency.value = oldTo;
    toCurrency.value = oldFrom;

    // Update result currency

    resultCurrency.textContent = oldFrom;

    // Convert automatically

    convertCurrency();

}


// 7. SAVE HISTORY WITH LOCAL STORAGE

function saveConversion(amount, from, to, converted) {

    let history = JSON.parse(
        localStorage.getItem("nexchangeHistory") || "[]"
    );

    const conversion = {

        amount: amount,
        from: from,
        to: to,
        result: converted,
        date: new Date().toLocaleString()

    };

    history.unshift(conversion);

    // Keep only last 10 conversions

    history = history.slice(0, 10);

    localStorage.setItem(
        "nexchangeHistory",
        JSON.stringify(history)
    );

    displayHistory();

}


// 8. DISPLAY HISTORY

function displayHistory() {

    const history = JSON.parse(
        localStorage.getItem("nexchangeHistory") || "[]"
    );

    historyList.innerHTML = "";

    if (history.length === 0) {

        historyList.textContent = "No conversions yet.";

        return;

    }

    history.forEach(item => {

        const historyItem = document.createElement("div");

        historyItem.style.padding = "15px 0";
        historyItem.style.borderBottom = "1px solid #293750";

        const details = document.createElement("p");

        details.textContent =
            formatNumber(item.amount) + " " + item.from
            + " → " + formatNumber(item.result) + " " + item.to;

        details.style.color = "#64D6BE";
        details.style.fontWeight = "bold";

        const date = document.createElement("small");

        date.textContent = item.date;
        date.style.color = "#94A3B8";

        historyItem.appendChild(details);
        historyItem.appendChild(date);

        historyList.appendChild(historyItem);

    });

}


// 9. CLEAR HISTORY

function clearHistory() {

    localStorage.removeItem("nexchangeHistory");

    displayHistory();

}


// 10. CURRENCY SEARCH FEATURE

function setupCurrencySearch(searchId, selectElement) {

    const searchInput = document.getElementById(searchId);

    if (!searchInput || !selectElement) return;

    // Save original options

    const originalOptions = Array.from(
        selectElement.options
    ).map(option => option.cloneNode(true));

    // Make options available for Swap

    selectElement.originalOptions = originalOptions;

    // Search event

    searchInput.addEventListener("input", function () {

        const searchText = this.value.toLowerCase().trim();

        const currentValue = selectElement.value;

        // Filter currencies

        const filteredOptions = originalOptions.filter(option => {

            return (
                option.textContent.toLowerCase().includes(searchText) ||
                option.value.toLowerCase().includes(searchText)
            );

        });

        // Update dropdown

        selectElement.replaceChildren(
            ...filteredOptions.map(
                option => option.cloneNode(true)
            )
        );

        if (filteredOptions.length > 0) {

            const currentExists = filteredOptions.some(
                option => option.value === currentValue
            );

            selectElement.value = currentExists
                ? currentValue
                : filteredOptions[0].value;

        } else {

            const noResult = new Option(
                "No currency found",
                ""
            );

            noResult.disabled = true;
            noResult.selected = true;

            selectElement.appendChild(noResult);

        }

    });

}


// 11. EVENT LISTENERS

convertButton.addEventListener("click", convertCurrency);

swapButton.addEventListener("click", swapCurrencies);

clearHistoryButton.addEventListener("click", clearHistory);


// 12. INITIALIZE APPLICATION

setupCurrencySearch("fromSearch", fromCurrency);

setupCurrencySearch("toSearch", toCurrency);

displayHistory();
/* =====================================
   13. POPULAR EXCHANGE RATES
===================================== */

async function loadPopularRates() {

    const rateElements = {
        usdEur: document.getElementById("rate-usd-eur"),
        usdTnd: document.getElementById("rate-usd-tnd"),
        eurGbp: document.getElementById("rate-eur-gbp"),
        usdJpy: document.getElementById("rate-usd-jpy")
    };

    // Display loading state

    Object.values(rateElements).forEach(element => {
        if (element) element.textContent = "Loading...";
    });

    try {

        // Fetch USD and EUR exchange rates

        const [usdResponse, eurResponse] = await Promise.all([
            fetch(API_URL + "USD"),
            fetch(API_URL + "EUR")
        ]);

        if (!usdResponse.ok || !eurResponse.ok) {
            throw new Error("Network error");
        }

        const [usdData, eurData] = await Promise.all([
            usdResponse.json(),
            eurResponse.json()
        ]);

        if (
            usdData.result !== "success" ||
            eurData.result !== "success"
        ) {
            throw new Error("API error");
        }

        // Get individual exchange rates

        const rates = {
            usdEur: usdData.rates.EUR,
            usdTnd: usdData.rates.TND,
            eurGbp: eurData.rates.GBP,
            usdJpy: usdData.rates.JPY
        };

        // Display rates

        function displayRate(element, rate, currency) {

            if (!element) return;

            if (typeof rate !== "number" ||
                !Number.isFinite(rate)) {

                element.textContent = "Unavailable";
                return;

            }

            element.textContent =
                formatNumber(rate) + " " + currency;

        }

        displayRate(rateElements.usdEur, rates.usdEur, "EUR");

        displayRate(rateElements.usdTnd, rates.usdTnd, "TND");

        displayRate(rateElements.eurGbp, rates.eurGbp, "GBP");

        displayRate(rateElements.usdJpy, rates.usdJpy, "JPY");

        console.log("Popular exchange rates loaded successfully.");

    }

    catch (error) {

        console.error("Popular rates error:", error);

        Object.values(rateElements).forEach(element => {

            if (element) {
                element.textContent = "Unavailable";
            }

        });

    }

}


// 14. LOAD POPULAR RATES ON STARTUP

// 14. REFRESH AND LOAD POPULAR RATES

const refreshButton = document.getElementById("refreshRates");
const lastUpdated = document.getElementById("lastUpdated");

async function refreshPopularRates() {

    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "↻ Updating...";
    }

    await loadPopularRates();

    if (lastUpdated) {
        const now = new Date();

        lastUpdated.textContent =
            "Last updated: " + now.toLocaleTimeString();
    }

    if (refreshButton) {
        refreshButton.disabled = false;
        refreshButton.textContent = "↻ Refresh";
    }
}

if (refreshButton) {
    refreshButton.addEventListener("click", refreshPopularRates);
}

// Load rates when the website opens

refreshPopularRates();
