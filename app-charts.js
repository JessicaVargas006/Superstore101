// ===== app-charts.js =====
// Chart rendering functions using Chart.js for various visualization types

/**
 * Render histogram for a numeric column
 * @param {Object} params - Parameters object
 * @param {Array} params.rows - Data rows
 * @param {string} params.col - Column name
 * @param {number} params.bins - Number of bins
 * @param {HTMLCanvasElement} params.canvas - Canvas element
 * @returns {Chart} Chart.js instance
 */
function renderHistogram({ rows, col, bins, canvas }) {
    const values = rows.map(r => toNumberSafe(r[col])).filter(v => !isNaN(v));
    
    if (values.length === 0) {
        return showEmptyChartMessage(canvas, 'No numeric data available');
    }
    
    // Calculate histogram bins
    const min = Math.min(...values);
    const max = Math.max(...values);
    const binWidth = (max - min) / bins;
    const binCounts = Array(bins).fill(0);
    const binLabels = [];
    
    // Create bin labels
    for (let i = 0; i < bins; i++) {
        const binStart = min + (i * binWidth);
        const binEnd = binStart + binWidth;
        binLabels.push(`${binStart.toFixed(2)}-${binEnd.toFixed(2)}`);
    }
    
    // Count values in each bin
    values.forEach(val => {
        let binIndex = Math.floor((val - min) / binWidth);
        if (binIndex >= bins) binIndex = bins - 1; // Handle edge case
        if (binIndex >= 0) binCounts[binIndex]++;
    });
    
    return createChart(canvas, {
        type: 'bar',
        data: {
            labels: binLabels,
            datasets: [{
                label: col,
                data: binCounts,
                backgroundColor: 'rgba(59, 130, 246, 0.6)',
                borderColor: 'rgba(59, 130, 246, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true },
                title: {
                    display: true,
                    text: `Distribution of ${col}`,
                    color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary')
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Frequency', color: getTextColor() },
                    ticks: { color: getTextColor() },
                    grid: { color: getGridColor() }
                },
                x: {
                    title: { display: true, text: col, color: getTextColor() },
                    ticks: { color: getTextColor(), maxRotation: 45, minRotation: 45 },
                    grid: { color: getGridColor() }
                }
            }
        }
    });
}

/**
 * Render bar chart showing top K values for a categorical column
 * @param {Object} params - Parameters object
 * @param {Array} params.rows - Data rows
 * @param {string} params.col - Column name
 * @param {number} params.k - Number of top values to show
 * @param {HTMLCanvasElement} params.canvas - Canvas element
 * @returns {Chart} Chart.js instance
 */
function renderBarTopK({ rows, col, k, canvas }) {
    const valueCounts = {};
    
    rows.forEach(row => {
        const val = row[col];
        if (val !== null && val !== undefined && val !== '') {
            valueCounts[val] = (valueCounts[val] || 0) + 1;
        }
    });
    
    const sorted = Object.entries(valueCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, k);
    
    if (sorted.length === 0) {
        return showEmptyChartMessage(canvas, 'No data available');
    }
    
    return createChart(canvas, {
        type: 'bar',
        data: {
            labels: sorted.map(([label]) => label),
            datasets: [{
                label: 'Count',
                data: sorted.map(([, count]) => count),
                backgroundColor: 'rgba(139, 92, 246, 0.6)',
                borderColor: 'rgba(139, 92, 246, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: `Top ${k} Values: ${col}`,
                    color: getTextColor()
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Count', color: getTextColor() },
                    ticks: { color: getTextColor() },
                    grid: { color: getGridColor() }
                },
                x: {
                    title: { display: true, text: col, color: getTextColor() },
                    ticks: { color: getTextColor(), maxRotation: 45, minRotation: 45 },
                    grid: { color: getGridColor() }
                }
            }
        }
    });
}

/**
 * Render scatter plot for two numeric columns, optionally colored by category
 * @param {Object} params - Parameters object
 * @param {Array} params.rows - Data rows
 * @param {string} params.xCol - X-axis column name
 * @param {string} params.yCol - Y-axis column name
 * @param {string|null} params.colorCol - Optional categorical column for coloring
 * @param {HTMLCanvasElement} params.canvas - Canvas element
 * @returns {Chart} Chart.js instance
 */
function renderScatter({ rows, xCol, yCol, colorCol, canvas }) {
    if (colorCol && colorCol !== 'None') {
        // Group by color column
        const groups = {};
        rows.forEach(row => {
            const x = toNumberSafe(row[xCol]);
            const y = toNumberSafe(row[yCol]);
            const color = row[colorCol] || 'Unknown';
            
            if (!isNaN(x) && !isNaN(y)) {
                if (!groups[color]) groups[color] = [];
                groups[color].push({ x, y });
            }
        });
        
        const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];
        const datasets = Object.entries(groups).map(([label, data], idx) => ({
            label,
            data,
            backgroundColor: colors[idx % colors.length],
            borderColor: colors[idx % colors.length],
            pointRadius: 4,
            pointHoverRadius: 6
        }));
        
        return createChart(canvas, {
            type: 'scatter',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: true, labels: { color: getTextColor() } },
                    title: {
                        display: true,
                        text: `${yCol} vs ${xCol} (colored by ${colorCol})`,
                        color: getTextColor()
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: xCol, color: getTextColor() },
                        ticks: { color: getTextColor() },
                        grid: { color: getGridColor() }
                    },
                    y: {
                        title: { display: true, text: yCol, color: getTextColor() },
                        ticks: { color: getTextColor() },
                        grid: { color: getGridColor() }
                    }
                }
            }
        });
    } else {
        // Single dataset
        const data = rows.map(row => ({
            x: toNumberSafe(row[xCol]),
            y: toNumberSafe(row[yCol])
        })).filter(point => !isNaN(point.x) && !isNaN(point.y));
        
        if (data.length === 0) {
            return showEmptyChartMessage(canvas, 'No valid data points');
        }
        
        return createChart(canvas, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: `${yCol} vs ${xCol}`,
                    data,
                    backgroundColor: 'rgba(59, 130, 246, 0.6)',
                    borderColor: 'rgba(59, 130, 246, 1)',
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: {
                        display: true,
                        text: `${yCol} vs ${xCol}`,
                        color: getTextColor()
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: xCol, color: getTextColor() },
                        ticks: { color: getTextColor() },
                        grid: { color: getGridColor() }
                    },
                    y: {
                        title: { display: true, text: yCol, color: getTextColor() },
                        ticks: { color: getTextColor() },
                        grid: { color: getGridColor() }
                    }
                }
            }
        });
    }
}

/**
 * Render box plot for a numeric column grouped by a categorical column
 * @param {Object} params - Parameters object
 * @param {Array} params.rows - Data rows
 * @param {string} params.numericCol - Numeric column name
 * @param {string} params.categoryCol - Categorical column name
 * @param {HTMLCanvasElement} params.canvas - Canvas element
 * @returns {Chart} Chart.js instance (using bar chart to simulate box plot)
 */
function renderBox({ rows, numericCol, categoryCol, canvas }) {
    // Group values by category
    const groups = {};
    
    rows.forEach(row => {
        const category = row[categoryCol] || 'Unknown';
        const value = toNumberSafe(row[numericCol]);
        
        if (!isNaN(value)) {
            if (!groups[category]) groups[category] = [];
            groups[category].push(value);
        }
    });
    
    // Calculate quartiles for each group (limit to top 10 categories)
    const groupStats = Object.entries(groups)
        .map(([category, values]) => {
            const sorted = values.sort((a, b) => a - b);
            const stats = calculateQuartiles(sorted);
            return { category, ...stats, count: values.length };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    
    if (groupStats.length === 0) {
        return showEmptyChartMessage(canvas, 'No data available for box plot');
    }
    
    // Create datasets for median, q1-q3 range, and min-max range
    const categories = groupStats.map(g => g.category);
    
    return createChart(canvas, {
        type: 'bar',
        data: {
            labels: categories,
            datasets: [
                {
                    label: 'Q1-Q3 Range',
                    data: groupStats.map(g => [g.q1, g.q3]),
                    backgroundColor: 'rgba(59, 130, 246, 0.3)',
                    borderColor: 'rgba(59, 130, 246, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Median',
                    data: groupStats.map(g => g.median),
                    type: 'line',
                    borderColor: 'rgba(239, 68, 68, 1)',
                    backgroundColor: 'rgba(239, 68, 68, 1)',
                    borderWidth: 3,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true, labels: { color: getTextColor() } },
                title: {
                    display: true,
                    text: `${numericCol} by ${categoryCol}`,
                    color: getTextColor()
                },
                tooltip: {
                    callbacks: {
                        afterLabel: function(context) {
                            const idx = context.dataIndex;
                            const stats = groupStats[idx];
                            return [
                                `Min: ${stats.min.toFixed(2)}`,
                                `Q1: ${stats.q1.toFixed(2)}`,
                                `Median: ${stats.median.toFixed(2)}`,
                                `Q3: ${stats.q3.toFixed(2)}`,
                                `Max: ${stats.max.toFixed(2)}`
                            ];
                        }
                    }
                }
            },
            scales: {
                y: {
                    title: { display: true, text: numericCol, color: getTextColor() },
                    ticks: { color: getTextColor() },
                    grid: { color: getGridColor() }
                },
                x: {
                    title: { display: true, text: categoryCol, color: getTextColor() },
                    ticks: { color: getTextColor(), maxRotation: 45, minRotation: 45 },
                    grid: { color: getGridColor() }
                }
            }
        }
    });
}

/**
 * Render correlation heatmap for numeric columns
 * @param {Object} params - Parameters object
 * @param {Array} params.rows - Data rows
 * @param {Array<string>} params.numericCols - Numeric column names
 * @param {HTMLElement} params.container - Container element for heatmap
 */
function renderCorrHeatmap({ rows, numericCols, container }) {
    if (!numericCols || numericCols.length < 2) {
        container.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--text-secondary);">Need at least 2 numeric columns for correlation</p>';
        return;
    }
    
    const { matrix, labels } = corrMatrix(rows, numericCols);
    
    // Create heatmap grid
    const n = labels.length;
    const grid = document.createElement('div');
    grid.className = 'heatmap-grid';
    grid.style.gridTemplateColumns = `100px repeat(${n}, 80px)`;
    grid.style.gridTemplateRows = `40px repeat(${n}, 80px)`;
    
    // Top-left corner (empty)
    const corner = document.createElement('div');
    corner.className = 'heatmap-cell heatmap-label';
    grid.appendChild(corner);
    
    // Column headers
    labels.forEach(label => {
        const cell = document.createElement('div');
        cell.className = 'heatmap-cell heatmap-label';
        cell.textContent = label.length > 10 ? label.substring(0, 8) + '...' : label;
        cell.title = label;
        grid.appendChild(cell);
    });
    
    // Data cells
    for (let i = 0; i < n; i++) {
        // Row header
        const rowHeader = document.createElement('div');
        rowHeader.className = 'heatmap-cell heatmap-label';
        rowHeader.textContent = labels[i].length > 12 ? labels[i].substring(0, 10) + '...' : labels[i];
        rowHeader.title = labels[i];
        grid.appendChild(rowHeader);
        
        // Correlation cells
        for (let j = 0; j < n; j++) {
            const cell = document.createElement('div');
            cell.className = 'heatmap-cell';
            const corr = matrix[i][j];
            
            if (isNaN(corr)) {
                cell.textContent = 'N/A';
                cell.style.backgroundColor = 'var(--bg-tertiary)';
            } else {
                cell.textContent = corr.toFixed(2);
                // Color based on correlation value (-1 to 1)
                const hue = corr >= 0 ? 210 : 0; // Blue for positive, red for negative
                const saturation = Math.abs(corr) * 100;
                const lightness = 50 + (1 - Math.abs(corr)) * 20;
                cell.style.backgroundColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
                cell.style.color = Math.abs(corr) > 0.5 ? 'white' : 'var(--text-primary)';
            }
            
            cell.title = `${labels[i]} × ${labels[j]}: ${isNaN(corr) ? 'N/A' : corr.toFixed(3)}`;
            grid.appendChild(cell);
        }
    }
    
    container.innerHTML = '';
    container.appendChild(grid);
}

/**
 * Create Chart.js instance, destroying any previous chart
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {Object} config - Chart.js configuration
 * @returns {Chart} Chart.js instance
 */
function createChart(canvas, config) {
    // Destroy existing chart if any
    if (appState.chartInstance) {
        appState.chartInstance.destroy();
        appState.chartInstance = null;
    }
    
    const ctx = canvas.getContext('2d');
    appState.chartInstance = new Chart(ctx, config);
    return appState.chartInstance;
}

/**
 * Show empty chart message
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {string} message - Message to display
 */
function showEmptyChartMessage(canvas, message) {
    if (appState.chartInstance) {
        appState.chartInstance.destroy();
        appState.chartInstance = null;
    }
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto';
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, canvas.width / 2, canvas.height / 2);
    
    return null;
}

/**
 * Get text color from CSS variables
 */
function getTextColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim();
}

/**
 * Get grid color from CSS variables
 */
function getGridColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--border-color').trim();
}
