// ===== app-core-ui.js =====
// UI rendering: filters, overview, charts orchestration

// ===== Filters =====
function buildFilters() {
    const container = document.getElementById('filtersContainer');
    container.innerHTML = '';
    appState.columnNames.forEach(col => {
        const type = appState.dataTypes[col];
        const group = document.createElement('div');
        group.className = 'filter-group';
        group.innerHTML = `<label class="filter-label">${col}</label><div class="filter-type">${type}</div>`;
        
        if (type === 'categorical') {
            const values = [...new Set(appState.rawData.map(r => r[col]))].filter(v => v).slice(0, 50);
            const checkboxGroup = document.createElement('div');
            checkboxGroup.className = 'filter-checkbox-group';
            values.forEach(val => {
                const checkbox = document.createElement('div');
                checkbox.className = 'filter-checkbox';
                checkbox.innerHTML = `<input type="checkbox" value="${val}" checked> ${val}`;
                checkbox.querySelector('input').addEventListener('change', () => updateFilters());
                checkboxGroup.appendChild(checkbox);
            });
            group.appendChild(checkboxGroup);
        } else if (type === 'numeric') {
            const values = appState.rawData.map(r => parseFloat(r[col])).filter(v => !isNaN(v));
            const min = Math.min(...values), max = Math.max(...values);
            const rangeDiv = document.createElement('div');
            rangeDiv.className = 'filter-range';
            rangeDiv.innerHTML = `<input type="number" class="filter-input" placeholder="Min" value="${min}" data-col="${col}" data-bound="min">
                <input type="number" class="filter-input" placeholder="Max" value="${max}" data-col="${col}" data-bound="max">`;
            rangeDiv.querySelectorAll('input').forEach(input => input.addEventListener('input', debounce(updateFilters, 300)));
            group.appendChild(rangeDiv);
        } else if (type === 'date') {
            const rangeDiv = document.createElement('div');
            rangeDiv.className = 'filter-range';
            rangeDiv.innerHTML = `<input type="date" class="filter-input" data-col="${col}" data-bound="from">
                <input type="date" class="filter-input" data-col="${col}" data-bound="to">`;
            rangeDiv.querySelectorAll('input').forEach(input => input.addEventListener('change', updateFilters));
            group.appendChild(rangeDiv);
        } else {
            const input = document.createElement('input');
            input.type = 'text'; input.className = 'filter-input';
            input.placeholder = 'Contains...'; input.dataset.col = col;
            input.addEventListener('input', debounce(updateFilters, 300));
            group.appendChild(input);
        }
        container.appendChild(group);
    });
}

function updateFilters() {
    const spec = {};
    appState.columnNames.forEach(col => {
        const type = appState.dataTypes[col];
        if (type === 'categorical') {
            const checked = Array.from(document.querySelectorAll('.filter-checkbox input:checked'))
                .filter(cb => cb.closest('.filter-group').querySelector('.filter-label').textContent === col)
                .map(cb => cb.value);
            if (checked.length > 0) spec[col] = { type: 'categorical', values: checked };
        } else if (type === 'numeric') {
            const minInput = document.querySelector(`input[data-col="${col}"][data-bound="min"]`);
            const maxInput = document.querySelector(`input[data-col="${col}"][data-bound="max"]`);
            if (minInput && maxInput) {
                const min = parseFloat(minInput.value), max = parseFloat(maxInput.value);
                if (!isNaN(min) || !isNaN(max)) spec[col] = { type: 'numeric', min, max };
            }
        } else if (type === 'text') {
            const input = document.querySelector(`input[data-col="${col}"]`);
            if (input && input.value.trim()) spec[col] = { type: 'text', value: input.value.trim().toLowerCase() };
        }
    });
    appState.filters = spec;
    applyFilters();
}

function applyFilters() {
    appState.filteredData = appState.rawData.filter(row => {
        for (const [col, filter] of Object.entries(appState.filters)) {
            const value = row[col];
            if (filter.type === 'categorical' && !filter.values.includes(value)) return false;
            if (filter.type === 'numeric') {
                const num = parseFloat(value);
                if (!isNaN(filter.min) && num < filter.min) return false;
                if (!isNaN(filter.max) && num > filter.max) return false;
            }
            if (filter.type === 'text' && !String(value).toLowerCase().includes(filter.value)) return false;
        }
        return true;
    });
    appState.currentData = appState.filteredData.filter(row => {
        if (!appState.searchTerm) return true;
        return Object.values(row).some(v => String(v).toLowerCase().includes(appState.searchTerm.toLowerCase()));
    });
    appState.currentPage = 1;
    renderOverview(); renderDataTable(); renderCurrentChart();
    App.notifyDataChange();
}

function resetFilters() {
    buildFilters();
    appState.filters = {};
    applyFilters();
}

// ===== Overview =====
function renderOverview() {
    const chipsDiv = document.getElementById('summaryChips');
    const rows = appState.filteredData.length, cols = appState.columnNames.length;
    const missing = appState.columnNames.reduce((sum, col) => 
        sum + appState.filteredData.filter(r => !r[col]).length, 0) / (rows * cols || 1) * 100;
    chipsDiv.innerHTML = `
        <div class="chip"><div class="chip-label">Rows</div><div class="chip-value">${rows.toLocaleString()}</div></div>
        <div class="chip"><div class="chip-label">Columns</div><div class="chip-value">${cols}</div></div>
        <div class="chip"><div class="chip-label">Missing</div><div class="chip-value">${missing.toFixed(1)}%</div></div>
    `;
    const dict = buildDataDictionary(appState.filteredData, appState.dataTypes);
    const table = document.getElementById('dataDictionary');
    table.innerHTML = '<thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Unique</th><th>Examples</th></tr></thead><tbody></tbody>';
    const tbody = table.querySelector('tbody');
    dict.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${row.column}</td><td>${row.type}</td><td>${row.missing}</td><td>${row.unique}</td><td>${row.examples}</td>`;
        tbody.appendChild(tr);
    });
}

function buildDataDictionary(rows, types) {
    const dict = [];
    Object.keys(rows[0] || {}).forEach(col => {
        const values = rows.map(r => r[col]).filter(v => v !== null && v !== '' && v !== undefined);
        const missing = rows.length - values.length;
        const unique = new Set(values).size;
        const examples = values.slice(0, 3).join(', ').substring(0, 50);
        dict.push({ column: col, type: types[col], missing: `${((missing / (rows.length || 1)) * 100).toFixed(1)}%`,
                   unique: unique, examples: examples });
    });
    return dict;
}

// ===== Chart Rendering Orchestration =====
function renderCurrentChart() {
    const type = appState.currentChart;
    const controlsDiv = document.getElementById('chartControls');
    controlsDiv.innerHTML = '';
    const canvas = document.getElementById('mainChart');
    const heatmap = document.getElementById('correlationHeatmap');
    const numCols = appState.columnNames.filter(c => appState.dataTypes[c] === 'numeric');
    const catCols = appState.columnNames.filter(c => appState.dataTypes[c] === 'categorical');
    
    if (type === 'correlation') {
        canvas.style.display = 'none';
        heatmap.classList.remove('hidden');
        if (numCols.length < 2) {
            heatmap.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--text-secondary)">Need at least 2 numeric columns</p>';
            return;
        }
        renderCorrHeatmap({ rows: appState.filteredData, numericCols: numCols, container: heatmap });
        return;
    }
    
    canvas.style.display = 'block';
    heatmap.classList.add('hidden');
    
    if (type === 'histogram') {
        if (numCols.length === 0) { showEmptyChartMessage(canvas, 'No numeric columns'); return; }
        controlsDiv.innerHTML = `<div class="control-group"><label class="control-label">Column</label>
            <select class="control-select" id="histCol">${numCols.map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="control-group"><label class="control-label">Bins</label>
            <input type="number" class="control-input" id="histBins" value="20" min="5" max="100"></div>`;
        document.getElementById('histCol').addEventListener('change', () => renderCurrentChart());
        document.getElementById('histBins').addEventListener('input', debounce(() => renderCurrentChart(), 300));
        const col = document.getElementById('histCol').value;
        const bins = parseInt(document.getElementById('histBins').value, 10);
        renderHistogram({ rows: appState.filteredData, col, bins, canvas });
    } else if (type === 'bar') {
        if (catCols.length === 0) { showEmptyChartMessage(canvas, 'No categorical columns'); return; }
        controlsDiv.innerHTML = `<div class="control-group"><label class="control-label">Column</label>
            <select class="control-select" id="barCol">${catCols.map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="control-group"><label class="control-label">Top K</label>
            <input type="number" class="control-input" id="barK" value="10" min="5" max="30"></div>`;
        document.getElementById('barCol').addEventListener('change', () => renderCurrentChart());
        document.getElementById('barK').addEventListener('input', debounce(() => renderCurrentChart(), 300));
        const col = document.getElementById('barCol').value;
        const k = parseInt(document.getElementById('barK').value, 10);
        renderBarTopK({ rows: appState.filteredData, col, k, canvas });
    } else if (type === 'scatter') {
        if (numCols.length < 2) { showEmptyChartMessage(canvas, 'Need at least 2 numeric columns'); return; }
        const colorOptions = ['None', ...catCols];
        controlsDiv.innerHTML = `<div class="control-group"><label class="control-label">X Axis</label>
            <select class="control-select" id="scatterX">${numCols.map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="control-group"><label class="control-label">Y Axis</label>
            <select class="control-select" id="scatterY">${numCols.map((c, i) => `<option ${i === 1 ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
            <div class="control-group"><label class="control-label">Color By</label>
            <select class="control-select" id="scatterColor">${colorOptions.map(c => `<option>${c}</option>`).join('')}</select></div>`;
        document.getElementById('scatterX').addEventListener('change', () => renderCurrentChart());
        document.getElementById('scatterY').addEventListener('change', () => renderCurrentChart());
        document.getElementById('scatterColor').addEventListener('change', () => renderCurrentChart());
        const xCol = document.getElementById('scatterX').value;
        const yCol = document.getElementById('scatterY').value;
        const colorCol = document.getElementById('scatterColor').value;
        renderScatter({ rows: appState.filteredData, xCol, yCol, colorCol, canvas });
    } else if (type === 'box') {
        if (numCols.length === 0 || catCols.length === 0) {
            showEmptyChartMessage(canvas, 'Need numeric and categorical columns');
            return;
        }
        controlsDiv.innerHTML = `<div class="control-group"><label class="control-label">Numeric Column</label>
            <select class="control-select" id="boxNumeric">${numCols.map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="control-group"><label class="control-label">Group By</label>
            <select class="control-select" id="boxCategory">${catCols.map(c => `<option>${c}</option>`).join('')}</select></div>`;
        document.getElementById('boxNumeric').addEventListener('change', () => renderCurrentChart());
        document.getElementById('boxCategory').addEventListener('change', () => renderCurrentChart());
        const numericCol = document.getElementById('boxNumeric').value;
        const categoryCol = document.getElementById('boxCategory').value;
        renderBox({ rows: appState.filteredData, numericCol, categoryCol, canvas });
    }
}

// ===== Download Handlers =====
function downloadChart() {
    if (appState.currentChart === 'correlation') {
        showToast('PNG download not available for heatmap. Use browser screenshot.', 'info');
        return;
    }
    if (appState.chartInstance) {
        downloadChartPNG(appState.chartInstance, `${appState.currentChart}-chart.png`);
        showToast('Chart downloaded!', 'success');
    } else {
        showToast('No chart to download', 'warning');
    }
}

function downloadFilteredCSV() {
    if (appState.currentData.length === 0) {
        showToast('No data to download', 'warning');
        return;
    }
    downloadCSV(appState.currentData, 'filtered-data.csv');
    showToast(`Downloaded ${appState.currentData.length} rows`, 'success');
}

// ===== Reset App =====
function resetApp() {
    if (!confirm('Reset the entire application? This will clear all loaded data.')) return;
    appState.rawData = []; appState.filteredData = []; appState.currentData = [];
    appState.selectedTable = null; appState.availableTables = []; appState.filters = {};
    appState.currentPage = 1; appState.searchTerm = '';
    if (appState.chartInstance) { appState.chartInstance.destroy(); appState.chartInstance = null; }
    document.getElementById('filtersSidebar').classList.add('hidden');
    document.getElementById('overviewSection').classList.add('hidden');
    document.getElementById('exploreSection').classList.add('hidden');
    document.getElementById('tableSection').classList.add('hidden');
    document.getElementById('tableSelectorContainer').classList.add('hidden');
    document.getElementById('emptyState').style.display = 'flex';
    document.getElementById('loadDataBtn').disabled = true;
    document.getElementById('notebookUpload').value = '';
    document.getElementById('csvUpload').value = '';
    document.getElementById('tableSearch').value = '';
    localStorage.removeItem('app');
    showToast('Application reset', 'success');
}

// ===== Table Handlers (delegate to app-table.js) =====
function handleTableSearch(e) {
    appState.searchTerm = e.target.value.toLowerCase().trim();
    appState.currentData = appState.filteredData.filter(row => {
        if (!appState.searchTerm) return true;
        return Object.values(row).some(v => String(v).toLowerCase().includes(appState.searchTerm));
    });
    appState.currentPage = 1;
    renderDataTable();
}

function handlePageSizeChange(e) {
    appState.pageSize = parseInt(e.target.value, 10);
    appState.currentPage = 1;
    renderDataTable();
    saveState('app', { currentChart: appState.currentChart, pageSize: appState.pageSize });
}
