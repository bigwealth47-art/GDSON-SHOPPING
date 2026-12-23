let monthlySalesChart = null;
let ordersOverviewChart = null;
let salesReportChart = null;

function salesReportChartPalette() {
    const dark = document.documentElement.dataset.theme === "dark";
    return {
        text: dark ? "#f4eee0" : "#504321",
        muted: dark ? "#b9b2a3" : "#756a50",
        grid: dark ? "rgba(212, 175, 55, .16)" : "rgba(117, 94, 31, .14)",
        surface: dark ? "#201d17" : "#f8f3e6",
        tooltip: dark ? "#171510" : "#332a16",
        green: dark ? "#D4AF37" : "#a98417",
        greenFill: dark ? "rgba(212, 175, 55, .2)" : "rgba(169, 132, 23, .14)"
    };
}

function salesReportChartOptions() {
    const colors = salesReportChartPalette();
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 450, easing: "easeOutQuart" },
        interaction: { mode: "index", intersect: false },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: colors.tooltip,
                titleColor: "#ffffff",
                bodyColor: "#f1f7f3",
                borderColor: colors.green,
                borderWidth: 1,
                padding: 11,
                cornerRadius: 9
            }
        },
        scales: {
            x: {
                grid: { display: false },
                border: { display: false },
                ticks: { color: colors.muted, maxRotation: 0, autoSkip: true, font: { size: 11, weight: "600" } }
            },
            y: {
                beginAtZero: true,
                border: { display: false, dash: [4, 4] },
                grid: { color: colors.grid, drawTicks: false },
                ticks: { color: colors.muted, padding: 9, font: { size: 11 }, callback: function(value) { return "₦" + Number(value).toLocaleString(); } }
            }
        }
    };
}

function refreshSalesReportTheme() {
    if (!salesReportChart) return;
    const colors = salesReportChartPalette();
    const dataset = salesReportChart.data.datasets[0];
    dataset.borderColor = colors.green;
    dataset.pointBackgroundColor = colors.green;
    dataset.pointBorderColor = colors.surface;
    dataset.backgroundColor = colors.greenFill;
    const scales = salesReportChart.options.scales || {};
    Object.keys(scales).forEach(function(axis) {
        if (scales[axis].ticks) scales[axis].ticks.color = colors.muted;
        if (scales[axis].grid && scales[axis].grid.display !== false) scales[axis].grid.color = colors.grid;
    });
    if (salesReportChart.options.plugins && salesReportChart.options.plugins.tooltip) {
        salesReportChart.options.plugins.tooltip.backgroundColor = colors.tooltip;
        salesReportChart.options.plugins.tooltip.borderColor = colors.green;
    }
    salesReportChart.update("none");
}

function updateAdminCharts(orders) {
    if (!Array.isArray(orders)) return;

    // MONTHLY ORDER VALUE
    const monthlyTotals = {};

    orders.forEach(function(order) {
        const date = order.createdAt && order.createdAt.toDate
            ? order.createdAt.toDate()
            : new Date(order.date);

        if (isNaN(date.getTime())) return;

        const month = date.toLocaleString("en-US", {
            month: "short",
            year: "numeric"
        });

        monthlyTotals[month] = (monthlyTotals[month] || 0) +
            (Number(order.total) || 0);
    });

    const monthlyLabels = Object.keys(monthlyTotals);
    const monthlyValues = Object.values(monthlyTotals);

    // ORDER STATUS COUNTS
    const statuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

    const statusCounts = statuses.map(function(status) {
        return orders.filter(function(order) {
            return String(order.status || "Pending").toLowerCase() === status.toLowerCase();
        }).length;
    });

    // MONTHLY SALES CHART
    const monthlyCanvas = document.getElementById("monthly-sales-chart");

    if (monthlyCanvas) {
        if (monthlySalesChart) monthlySalesChart.destroy();

        monthlySalesChart = new Chart(monthlyCanvas, {
            type: "bar",
            data: {
                labels: monthlyLabels,
                datasets: [{
                    label: "Order Value (₦)",
                    data: monthlyValues,
                    backgroundColor: "#D4AF37",
                    borderColor: "#F1D27A",
                    borderWidth: 1,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // ORDERS OVERVIEW CHART
    const ordersCanvas = document.getElementById("orders-chart");

    if (ordersCanvas) {
        if (ordersOverviewChart) ordersOverviewChart.destroy();

        ordersOverviewChart = new Chart(ordersCanvas, {
            type: "doughnut",
            data: {
                labels: statuses,
                datasets: [{
                    data: statusCounts,
                    backgroundColor: ["#D4AF37", "#F1D27A", "#a98417", "#8c6c13", "#66500f"],
                    borderColor: "#171510",
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
    // SALES REPORTS CHART
    const salesCanvas = document.getElementById("sales-chart");

    if (salesCanvas) {
        if (salesReportChart) salesReportChart.destroy();

        salesReportChart = new Chart(salesCanvas, {
            type: "line",
            data: {
                labels: monthlyLabels,
                datasets: [{
                    label: "Monthly Order Value (₦)",
                    data: monthlyValues,
                    borderColor: salesReportChartPalette().green,
                    backgroundColor: salesReportChartPalette().greenFill,
                    pointBackgroundColor: salesReportChartPalette().green,
                    pointBorderColor: salesReportChartPalette().surface,
                    pointBorderWidth: 3,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.34
                }]
            },
            options: salesReportChartOptions()
        });
    }
}

new MutationObserver(refreshSalesReportTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
});
