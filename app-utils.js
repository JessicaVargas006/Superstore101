// ===== app-utils.js =====
// Utility functions for data manipulation, downloads, correlation analysis, and state management

/**
 * Debounce function - delays execution until after wait time has passed since last call
 * @param {Function} fn - Function to debounce
 * @param {number} ms - Milliseconds to wait
 * @returns {Function} Debounced function
 */
function debounce(fn, ms) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(this, args), ms);
    };
}

/**
 * Download rows as CSV file
 * @param {Array} rows - Array of row objects
 * @param {string} filename - Desired filename
 */
function downloadCSV(rows, filename = 'data.csv') {
    if (!rows || rows.length === 0) {
        alert('No data to download');
        return;
    }
    
    const headers = Object.keys(rows[0]);
    const csvContent = [
        headers.join(','),
        ...rows.map(row => 
            headers.map(header => {
                const value = row[header];
                // Escape values containing commas or quotes
                if (value === null || value === undefined) return '';
                const str = String(value);
                if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                    return `"${str.replace(/"/g, '""')}"`;
                }
                return str;
            }).join(',')
        )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * Download chart as PNG image
 * @param {Chart} chart - Chart.js instance or canvas element
 * @param {string} filename - Desired filename
 */
function downloadChartPNG(chart, filename = 'chart.png') {
    try {
        let canvas;
        
        // Handle Chart.js instance
        if (chart && chart.canvas) {
            canvas = chart.canvas;
        } else if (chart && chart.tagName === 'CANVAS') {
            canvas = chart;
        } else {
            alert('No chart to download');
            return;
        }
        
        // Convert canvas to blob and download
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = filename;
            link.href = url;
            link.click();
            URL.revokeObjectURL(url);
        });
    } catch (error) {
        console.error('Error downloading chart:', error);
        alert('Error downloading chart');
    }
}

/**
 * Safely convert value to number
 * @param {any} v - Value to convert
 * @returns {number} Parsed number or NaN
 */
function toNumberSafe(v) {
    if (v === null || v === undefined || v === '') return NaN;
    const num = parseFloat(v);
    return isFinite(num) ? num : NaN;
}

/**
 * Calculate Pearson correlation coefficient between two numeric arrays
 * @param {Array<number>} a - First array
 * @param {Array<number>} b - Second array
 * @returns {number} Correlation coefficient (-1 to 1) or NaN if invalid
 */
function pearsonCorr(a, b) {
    if (!a || !b || a.length !== b.length || a.length === 0) return NaN;
    
    const n = a.length;
    let sumA = 0, sumB = 0, sumAB = 0, sumA2 = 0, sumB2 = 0;
    
    for (let i = 0; i < n; i++) {
        const valA = a[i];
        const valB = b[i];
        if (isNaN(valA) || isNaN(valB)) continue;
        
        sumA += valA;
        sumB += valB;
        sumAB += valA * valB;
        sumA2 += valA * valA;
        sumB2 += valB * valB;
    }
    
    const numerator = (n * sumAB) - (sumA * sumB);
    const denominator = Math.sqrt(((n * sumA2) - (sumA * sumA)) * ((n * sumB2) - (sumB * sumB)));
    
    if (denominator === 0) return NaN;
    return numerator / denominator;
}

/**
 * Calculate correlation matrix for numeric columns
 * @param {Array} rows - Data rows
 * @param {Array<string>} numericCols - Column names to include
 * @returns {Object} Object with matrix (2D array) and labels (column names)
 */
function corrMatrix(rows, numericCols) {
    if (!rows || rows.length === 0 || !numericCols || numericCols.length === 0) {
        return { matrix: [], labels: [] };
    }
    
    const n = numericCols.length;
    const matrix = Array(n).fill(0).map(() => Array(n).fill(0));
    
    // Extract numeric data for each column
    const columnData = numericCols.map(col => 
        rows.map(row => toNumberSafe(row[col])).filter(v => !isNaN(v))
    );
    
    // Calculate correlations
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (i === j) {
                matrix[i][j] = 1.0;
            } else {
                // Align the arrays by filtering out NaN pairs
                const dataI = columnData[i];
                const dataJ = columnData[j];
                const minLen = Math.min(dataI.length, dataJ.length);
                matrix[i][j] = pearsonCorr(dataI.slice(0, minLen), dataJ.slice(0, minLen));
            }
        }
    }
    
    return { matrix, labels: numericCols };
}

/**
 * Paginate array of rows
 * @param {Array} rows - All rows
 * @param {number} page - Current page (1-indexed)
 * @param {number} pageSize - Rows per page
 * @returns {Object} Object with pageRows and totalPages
 */
function paginate(rows, page, pageSize) {
    if (!rows || rows.length === 0) {
        return { pageRows: [], totalPages: 0 };
    }
    
    const totalPages = Math.ceil(rows.length / pageSize);
    const validPage = Math.max(1, Math.min(page, totalPages));
    const startIdx = (validPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, rows.length);
    const pageRows = rows.slice(startIdx, endIdx);
    
    return { pageRows, totalPages };
}

/**
 * Sample array randomly without replacement
 * @param {Array} arr - Array to sample
 * @param {number} n - Number of items to sample
 * @returns {Array} Sampled array
 */
function sampleArray(arr, n) {
    if (!arr || arr.length <= n) return arr;
    
    const sampled = [];
    const indices = new Set();
    
    while (sampled.length < n) {
        const idx = Math.floor(Math.random() * arr.length);
        if (!indices.has(idx)) {
            indices.add(idx);
            sampled.push(arr[idx]);
        }
    }
    
    return sampled;
}

/**
 * Save application state to localStorage
 */
function saveStateToLocalStorage() {
    try {
        const state = {
            currentChart: appState.currentChart,
            filters: appState.filters,
            pageSize: appState.pageSize,
            timestamp: Date.now()
        };
        localStorage.setItem('appState', JSON.stringify(state));
    } catch (error) {
        console.warn('Failed to save state:', error);
    }
}

/**
 * Load application state from localStorage
 */
function loadStateFromLocalStorage() {
    try {
        const saved = localStorage.getItem('appState');
        if (saved) {
            const state = JSON.parse(saved);
            
            // Only restore if recent (within 24 hours)
            if (state.timestamp && (Date.now() - state.timestamp < 24 * 60 * 60 * 1000)) {
                if (state.currentChart) {
                    appState.currentChart = state.currentChart;
                }
                if (state.pageSize) {
                    appState.pageSize = state.pageSize;
                    const select = document.getElementById('pageSize');
                    if (select) select.value = state.pageSize;
                }
                // Note: filters will be restored when data is loaded
                return state;
            }
        }
    } catch (error) {
        console.warn('Failed to load state:', error);
    }
    return null;
}

/**
 * Hide empty state message
 */
function hideEmptyState() {
    const emptyState = document.getElementById('emptyState');
    if (emptyState) emptyState.style.display = 'none';
}

/**
 * Show empty state message
 */
function showEmptyState() {
    const emptyState = document.getElementById('emptyState');
    if (emptyState) emptyState.style.display = 'flex';
}

/**
 * Calculate quartiles for box plot
 * @param {Array<number>} values - Sorted numeric values
 * @returns {Object} Object with min, q1, median, q3, max
 */
function calculateQuartiles(values) {
    if (!values || values.length === 0) {
        return { min: 0, q1: 0, median: 0, q3: 0, max: 0 };
    }
    
    const sorted = values.filter(v => !isNaN(v)).sort((a, b) => a - b);
    const n = sorted.length;
    
    if (n === 0) {
        return { min: 0, q1: 0, median: 0, q3: 0, max: 0 };
    }
    
    const getPercentile = (arr, p) => {
        const index = (p / 100) * (arr.length - 1);
        const lower = Math.floor(index);
        const upper = Math.ceil(index);
        const weight = index - lower;
        return arr[lower] * (1 - weight) + arr[upper] * weight;
    };
    
    return {
        min: sorted[0],
        q1: getPercentile(sorted, 25),
        median: getPercentile(sorted, 50),
        q3: getPercentile(sorted, 75),
        max: sorted[n - 1]
    };
}

/**
 * Get color with opacity
 * @param {string} color - Base color
 * @param {number} alpha - Opacity (0-1)
 * @returns {string} RGBA color string
 */
function getColorWithAlpha(color, alpha) {
    // Simple helper to convert hex to rgba
    if (color.startsWith('#')) {
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return color;
}
