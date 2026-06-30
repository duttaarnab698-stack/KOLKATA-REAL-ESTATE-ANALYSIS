// Load dashboard data from results.json and render it into the UI.
const DATA_URL = "results.json";

document.addEventListener("DOMContentLoaded", () => {
    loadDashboardData();
});

async function loadDashboardData() {
    try {
        const response = await fetch(DATA_URL);

        if (!response.ok) {
            throw new Error(`Unable to load ${DATA_URL}`);
        }

        const results = await response.json();

        renderKpis(results.kpi_summary);
        renderCostliestProperty(results.costliest_property);
        renderFurnishingTable(results.furnishing_summary);
        renderTopCostliestTable(results.top_10_costliest_properties);
        renderBestValueTable(results.best_value_for_money_properties);
        renderRecommendationCards(results.business_recommendations);
    } catch (error) {
        renderDataError(error);
    }
}

function renderKpis(summary) {
    setCounterValue("totalProperties", summary.total_properties, "", "");
    setCounterValue("averagePrice", summary.average_price_lakh, "Rs. ", "L");
    setCounterValue("averageArea", summary.average_area_sqft, "", " sqft");
    setCounterValue("averageBhk", summary.average_bhk, "", "");

    const summaryCopy = document.querySelector("#summaryCopy");
    if (summaryCopy) {
        summaryCopy.textContent = `Average price is ${summary.average_price}, average area is ${summary.average_area_sqft} sqft, and average BHK is ${summary.average_bhk}.`;
    }
}

function setCounterValue(elementId, value, prefix, suffix) {
    const element = document.getElementById(elementId);
    if (!element) return;

    element.dataset.counter = value;
    element.dataset.prefix = prefix;
    element.dataset.suffix = suffix;
    element.textContent = "0";

    if (typeof window.animateDashboardCounter === "function") {
        window.animateDashboardCounter(element);
    } else {
        element.textContent = `${prefix}${value}${suffix}`;
    }
}

function renderCostliestProperty(property) {
    const name = document.querySelector("#costliestName");
    const details = document.querySelector("#costliestDetails");

    if (!name || !details) return;

    name.textContent = property.name;
    details.innerHTML = [
        detailItem("Price", property.price),
        detailItem("Area", `${property.area_sqft} sqft`),
        detailItem("BHK", property.bhk),
        detailItem("Status", property.status),
        detailItem("Transaction", property.transaction),
        detailItem("Furnishing", property.furnishing),
    ].join("");
}

function detailItem(label, value) {
    return `
        <div>
            <dt>${escapeHtml(label)}</dt>
            <dd>${escapeHtml(value)}</dd>
        </div>
    `;
}

function renderFurnishingTable(rows) {
    const body = document.querySelector("#furnishingTableBody");
    if (!body) return;

    body.innerHTML = rows.map((row) => `
        <tr>
            <td>${escapeHtml(row.furnishing)}</td>
            <td>Rs. ${escapeHtml(row.average_price_lakh)}L</td>
            <td>${escapeHtml(row.average_area_sqft)} sqft</td>
            <td>${escapeHtml(row.property_count)}</td>
        </tr>
    `).join("");
}

function renderTopCostliestTable(rows) {
    const body = document.querySelector("#topCostliestTableBody");
    if (!body) return;

    body.innerHTML = rows.map((property) => `
        <tr>
            <td>${escapeHtml(property.name)}</td>
            <td>${escapeHtml(property.price)}</td>
            <td>${escapeHtml(property.area_sqft)} sqft</td>
            <td>${escapeHtml(property.status)}</td>
        </tr>
    `).join("");
}

function renderBestValueTable(rows) {
    const body = document.querySelector("#bestValueTableBody");
    if (!body) return;

    body.innerHTML = rows.map((property) => `
        <tr>
            <td>${escapeHtml(property.name)}</td>
            <td>${escapeHtml(property.price)}</td>
            <td>${escapeHtml(property.area_sqft)} sqft</td>
            <td>Rs. ${escapeHtml(property.price_per_sqft)}</td>
        </tr>
    `).join("");
}

function renderRecommendationCards(recommendations) {
    const container = document.querySelector("#recommendationCards");
    if (!container) return;

    container.innerHTML = recommendations.insights.map((insight, index) => `
        <article class="recommend-card glass-card">
            <span>Insight ${index + 1}</span>
            <h3>Business Recommendation</h3>
            <p>${escapeHtml(insight)}</p>
        </article>
    `).join("");
}

function renderDataError(error) {
    const message = `Data could not be loaded: ${error.message}`;

    [
        "#totalProperties",
        "#averagePrice",
        "#averageArea",
        "#averageBhk",
        "#costliestName",
    ].forEach((selector) => {
        const element = document.querySelector(selector);
        if (element) element.textContent = "Unavailable";
    });

    [
        "#furnishingTableBody",
        "#topCostliestTableBody",
        "#bestValueTableBody",
    ].forEach((selector) => {
        const body = document.querySelector(selector);
        if (body) body.innerHTML = `<tr><td colspan="4">${escapeHtml(message)}</td></tr>`;
    });

    const recommendations = document.querySelector("#recommendationCards");
    if (recommendations) {
        recommendations.innerHTML = `
            <article class="recommend-card glass-card">
                <span>Error</span>
                <h3>Unable to load recommendations</h3>
                <p>${escapeHtml(message)}</p>
            </article>
        `;
    }
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
