const CHART_DATA_URL = "results.json";
let chartResults = null;
let chartInstances = [];

document.addEventListener("DOMContentLoaded", () => {
    loadCharts();
});

window.addEventListener("dashboard-theme-change", () => {
    if (chartResults) {
        renderCharts(chartResults);
    }
});

async function loadCharts() {
    try {
        if (typeof Chart === "undefined") {
            throw new Error("Chart.js is not available.");
        }

        const response = await fetch(CHART_DATA_URL);

        if (!response.ok) {
            throw new Error(`Unable to load ${CHART_DATA_URL}`);
        }

        chartResults = await response.json();
        renderCharts(chartResults);
    } catch (error) {
        showChartError(error);
    }
}

function renderCharts(results) {
    const theme = getChartTheme();

    chartInstances.forEach((chart) => chart.destroy());
    chartInstances = [];

    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = theme.muted;
    Chart.defaults.plugins.tooltip.backgroundColor = theme.tooltipBackground;
    Chart.defaults.plugins.tooltip.borderColor = theme.line;
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.padding = 12;
    Chart.defaults.plugins.tooltip.titleColor = theme.text;
    Chart.defaults.plugins.tooltip.bodyColor = theme.text;

    renderAreaPriceChart(results.scatter_plot_data, theme);
    renderAveragePriceByBhkChart(results.average_price_by_bhk, theme);
    renderAveragePriceByStatusChart(results.average_price_by_status, theme);
    renderPriceDistributionChart(results.price_distribution_data, theme);
}

function renderAreaPriceChart(scatterData, theme) {
    const canvas = document.querySelector("#areaPriceChart");
    const points = Array.isArray(scatterData?.points) ? scatterData.points : [];
    if (!canvas || !points.length) return;

    const chartPoints = points
        .map((point) => ({
            x: toNumber(point.area_sqft),
            y: toNumber(point.price_lakh),
            propertyName: point.property_name,
            bhk: point.bhk,
        }))
        .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));

    const options = baseOptions(theme);
    const chart = new Chart(canvas, {
        type: "scatter",
        data: {
            datasets: [{
                label: "Properties",
                data: chartPoints,
                backgroundColor: transparent(theme.blue, 0.72),
                borderColor: theme.blue,
                pointRadius: 4,
                pointHoverRadius: 7,
                pointBorderWidth: 1,
                pointBorderColor: theme.surface,
            }],
        },
        options: {
            ...baseOptions(theme),
            animation: {
                duration: 1100,
                easing: "easeOutQuart",
            },
            plugins: {
                ...options.plugins,
                title: chartTitle("Area vs Price", theme),
                legend: legendOptions(theme),
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const point = context.raw;
                            return [
                                point.propertyName || context.dataset.label,
                                `Area: ${formatNumber(point.x)} sqft`,
                                `Price: Rs. ${formatNumber(point.y)}L`,
                                `BHK: ${formatNumber(point.bhk)}`,
                            ];
                        },
                    },
                },
            },
            scales: {
                x: axisOptions("Area (sqft)", theme),
                y: axisOptions("Price (Lakhs)", theme),
            },
        },
    });
    chartInstances.push(chart);
}

function renderAveragePriceByBhkChart(rows, theme) {
    const canvas = document.querySelector("#bhkPriceChart");
    const items = Array.isArray(rows) ? rows : [];
    if (!canvas || !items.length) return;

    const sortedItems = [...items].sort((a, b) => toNumber(a.bhk) - toNumber(b.bhk));
    const labels = sortedItems.map((item) => `${formatNumber(item.bhk)} BHK`);
    const values = sortedItems.map((item) => toNumber(item.average_price_lakh));
    const gradient = verticalGradient(canvas, theme.blue, theme.cyan);

    const chart = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Average Price",
                data: values,
                backgroundColor: gradient,
                borderColor: theme.blue,
                borderWidth: 1,
                borderRadius: 8,
                hoverBackgroundColor: theme.cyan,
            }],
        },
        options: barOptions("Average Price by BHK", "BHK", "Average Price (Lakhs)", theme),
    });
    chartInstances.push(chart);
}

function renderAveragePriceByStatusChart(rows, theme) {
    const canvas = document.querySelector("#statusPriceChart");
    const items = Array.isArray(rows) ? rows : [];
    if (!canvas || !items.length) return;

    const labels = items.map((item) => item.status);
    const values = items.map((item) => toNumber(item.average_price_lakh));
    const gradient = verticalGradient(canvas, theme.purple, theme.blue);

    const chart = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Average Price",
                data: values,
                backgroundColor: gradient,
                borderColor: theme.purple,
                borderWidth: 1,
                borderRadius: 8,
                hoverBackgroundColor: theme.blue,
            }],
        },
        options: barOptions("Average Price by Property Status", "Status", "Average Price (Lakhs)", theme),
    });
    chartInstances.push(chart);
}

function renderPriceDistributionChart(rows, theme) {
    const canvas = document.querySelector("#priceDistributionChart");
    const items = Array.isArray(rows) ? rows : [];
    if (!canvas || !items.length) return;

    const labels = items.map((item) => item.range);
    const values = items.map((item) => toNumber(item.property_count));
    const gradient = verticalGradient(canvas, theme.cyan, theme.green);

    const chart = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Property Count",
                data: values,
                backgroundColor: gradient,
                borderColor: theme.cyan,
                borderWidth: 1,
                borderRadius: 8,
                barPercentage: 1,
                categoryPercentage: 0.96,
            }],
        },
        options: barOptions("Property Price Distribution", "Price Range", "Property Count", theme),
    });
    chartInstances.push(chart);
}

function barOptions(title, xTitle, yTitle, theme) {
    const options = baseOptions(theme);

    return {
        ...options,
        animation: {
            duration: 1000,
            easing: "easeOutQuart",
        },
        plugins: {
            ...options.plugins,
            title: chartTitle(title, theme),
            legend: legendOptions(theme),
            tooltip: {
                callbacks: {
                    label: (context) => `${context.dataset.label}: ${formatNumber(context.parsed.y)}`,
                },
            },
        },
        scales: {
            x: axisOptions(xTitle, theme),
            y: axisOptions(yTitle, theme),
        },
    };
}

function baseOptions(theme) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            intersect: false,
            mode: "nearest",
        },
        plugins: {
            legend: legendOptions(theme),
        },
    };
}

function axisOptions(title, theme) {
    return {
        title: {
            display: true,
            text: title,
            color: theme.text,
            font: {
                weight: "700",
            },
        },
        grid: {
            color: theme.line,
            drawBorder: false,
        },
        ticks: {
            color: theme.muted,
            callback: (value) => formatNumber(value),
        },
    };
}

function chartTitle(text, theme) {
    return {
        display: true,
        text,
        align: "start",
        color: theme.text,
        font: {
            size: 16,
            weight: "800",
        },
        padding: {
            bottom: 14,
        },
    };
}

function legendOptions(theme) {
    return {
        display: true,
        position: "bottom",
        labels: {
            color: theme.muted,
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            padding: 18,
        },
    };
}

function verticalGradient(canvas, startColor, endColor) {
    const context = canvas.getContext("2d");
    const gradient = context.createLinearGradient(0, 0, 0, canvas.parentElement.clientHeight || canvas.height);
    gradient.addColorStop(0, startColor);
    gradient.addColorStop(1, endColor);
    return gradient;
}

function getChartTheme() {
    const styles = getComputedStyle(document.body);

    return {
        text: cssValue(styles, "--text", "#0f172a"),
        muted: cssValue(styles, "--muted", "#64748b"),
        line: cssValue(styles, "--line", "rgba(148, 163, 184, 0.25)"),
        surface: cssValue(styles, "--surface", "#ffffff"),
        tooltipBackground: cssValue(styles, "--surface-strong", "#ffffff"),
        blue: cssValue(styles, "--blue", "#2563eb"),
        cyan: cssValue(styles, "--cyan", "#06b6d4"),
        purple: cssValue(styles, "--purple", "#7c3aed"),
        green: cssValue(styles, "--green", "#10b981"),
    };
}

function cssValue(styles, name, fallback) {
    return styles.getPropertyValue(name).trim() || fallback;
}

function transparent(color, alpha) {
    if (color.startsWith("#")) {
        const value = color.slice(1);
        const full = value.length === 3
            ? value.split("").map((item) => item + item).join("")
            : value;
        const red = parseInt(full.slice(0, 2), 16);
        const green = parseInt(full.slice(2, 4), 16);
        const blue = parseInt(full.slice(4, 6), 16);
        return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
    }

    return color;
}

function toNumber(value) {
    return Number.parseFloat(value);
}

function formatNumber(value) {
    const number = toNumber(value);
    if (!Number.isFinite(number)) return value;

    return new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 2,
    }).format(number);
}

function showChartError(error) {
    document.querySelectorAll(".chart-frame").forEach((frame) => {
        frame.innerHTML = `<p class="chart-error">Charts could not be loaded: ${escapeChartHtml(error.message)}</p>`;
    });
}

function escapeChartHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
