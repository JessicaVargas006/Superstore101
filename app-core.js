// ===== app-core.js =====
// Core application state, data loading, parsing, filters, and UI orchestration

// ===== Global State =====
const appState = {
    rawData: [], filteredData: [], currentData: [], dataTypes: {}, columnNames: [],
    filters: {}, currentPage: 1, pageSize: 25, sortColumn: null, sortDirection: 'asc',
    searchTerm: '', selectedTable: null, availableTables: [], currentChart: 'histogram',
    chartInstance: null, subscribers: [], dataReadyCallbacks: []
};

// Sample Superstore data
const SAMPLE_CSV = `Order ID,Order Date,Ship Date,Ship Mode,Customer ID,Customer Name,Segment,Country,City,State,Region,Category,Sub-Category,Product Name,Sales,Quantity,Discount,Profit
CA-2016-152156,11/8/2016,11/11/2016,Second Class,CG-12520,Claire Gute,Consumer,United States,Henderson,Kentucky,South,Furniture,Bookcases,Bush Somerset Collection,261.96,2,0,41.9136
CA-2016-152156,11/8/2016,11/11/2016,Second Class,CG-12520,Claire Gute,Consumer,United States,Henderson,Kentucky,South,Furniture,Chairs,Hon Deluxe Stacking Chairs,731.94,3,0,219.582
CA-2016-138688,6/12/2016,6/16/2016,Second Class,DV-13045,Darrin Van Huff,Corporate,United States,Los Angeles,California,West,Office Supplies,Labels,Self-Adhesive Labels,14.62,2,0,6.8714
US-2015-108966,10/11/2015,10/18/2015,Standard Class,SO-20335,Sean O'Donnell,Consumer,United States,Fort Lauderdale,Florida,South,Furniture,Tables,Bretford Rectangular Table,957.58,5,0.45,-383.03
CA-2014-115812,6/9/2014,6/14/2014,Standard Class,BH-11710,Brosina Hoffman,Consumer,United States,Los Angeles,California,West,Furniture,Furnishings,Eldon Desk Accessories,48.86,7,0,14.17
CA-2017-114412,4/15/2017,4/20/2017,Standard Class,AA-10480,Andrew Allen,Consumer,United States,Concord,North Carolina,South,Furniture,Tables,DMI Eclipse Bookcases,18.50,3,0.2,5.78
CA-2016-161389,12/5/2016,12/10/2016,Standard Class,IM-15070,Irene Maddox,Consumer,United States,Seattle,Washington,West,Office Supplies,Binders,Fellowes Binding Machine,407.98,3,0.2,132.59
US-2015-118983,11/22/2015,11/26/2015,Standard Class,HP-14815,Harold Pawlan,Home Office,United States,Fort Worth,Texas,Central,Office Supplies,Appliances,Holmes Air Purifier,68.81,5,0.8,-123.86
CA-2014-105893,11/11/2014,11/18/2014,Standard Class,PK-19075,Pete Kriz,Consumer,United States,Madison,Wisconsin,Central,Furniture,Tables,Chromcraft Conference Tables,1706.18,9,0.2,85.31
CA-2016-121755,1/16/2016,1/20/2016,Second Class,SC-20770,Sandra Colby,Consumer,United States,New York City,New York,East,Office Supplies,Appliances,Hoover Vacuum Belt,23.04,2,0.2,9.10
CA-2015-106320,9/25/2015,9/30/2015,Standard Class,KB-16600,Karl Brown,Consumer,United States,Columbia,South Carolina,South,Furniture,Bookcases,O'Sullivan Bookcases,198.88,4,0.2,51.51
CA-2016-145317,8/23/2016,8/27/2016,Second Class,CC-12370,Clay Cheatham,Consumer,United States,Miami,Florida,South,Office Supplies,Paper,Xerox 1920,19.44,4,0.2,5.96
US-2015-150630,9/17/2015,9/21/2015,Standard Class,JW-15220,Jim Womack,Consumer,United States,Seattle,Washington,West,Office Supplies,Binders,Cardinal Ring Binder,114.36,4,0.2,30.52
CA-2017-120327,2/13/2017,2/15/2017,First Class,NB-18475,Nora Bantigue,Consumer,United States,Decatur,Illinois,Central,Technology,Phones,Avaya IP Phone,194.88,3,0.2,14.62
CA-2017-137330,12/9/2017,12/11/2017,First Class,AG-10465,Andy Gerbode,Consumer,United States,Lakewood,Ohio,East,Office Supplies,Paper,Xerox 1967,8.56,2,0.2,2.48`;

// ===== Public API =====
window.App = {
    getTypes: () => appState.dataTypes,
    getFilteredRows: () => appState.filteredData,
    getColumns: () => appState.columnNames,
    getCurrentChart: () => appState.currentChart,
    setCurrentChart: (type) => { appState.currentChart = type; },
    getChartInstance: () => appState.chartInstance,
    setChartInstance: (chart) => { appState.chartInstance = chart; },
    onDataChange: (cb) => { appState.subscribers.push(cb); },
    onDataReady: (cb) => { appState.dataReadyCallbacks.push(cb); },
    notifyDataChange: () => { appState.subscribers.forEach(cb => cb()); }
};

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    const saved = loadState('app', null);
    if (saved) {
        appState.pageSize = saved.pageSize || 25;
        appState.currentChart = saved.currentChart || 'histogram';
        document.getElementById('pageSize').value = appState.pageSize;
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.chart === appState.currentChart);
        });
    }
});

function initializeApp() {
    if (typeof dayjs !== 'undefined' && dayjs.extend && window.dayjs_plugin_customParseFormat) {
        dayjs.extend(window.dayjs_plugin_customParseFormat);
    }
    const theme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('.theme-icon').textContent = theme === 'dark' ? '🌙' : '☀️';
}

function setupEventListeners() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('resetApp').addEventListener('click', resetApp);
    document.getElementById('notebookUpload').addEventListener('change', handleNotebookUpload);
    document.getElementById('csvUpload').addEventListener('change', handleCSVUpload);
    document.getElementById('pasteDataBtn').addEventListener('click', () => document.getElementById('pasteModal').classList.remove('hidden'));
    document.getElementById('loadSampleBtn').addEventListener('click', loadSampleData);
    document.getElementById('loadDataBtn').addEventListener('click', loadSelectedData);
    document.getElementById('closePasteModal').addEventListener('click', () => document.getElementById('pasteModal').classList.add('hidden'));
    document.getElementById('cancelPaste').addEventListener('click', () => document.getElementById('pasteModal').classList.add('hidden'));
    document.getElementById('usePastedData').addEventListener('click', handlePastedData);
    document.getElementById('resetFilters').addEventListener('click', resetFilters);
    document.querySelectorAll('.chart-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            appState.currentChart = e.target.dataset.chart;
            renderCurrentChart();
            saveState('app', { currentChart: appState.currentChart, pageSize: appState.pageSize });
        });
    });
    document.getElementById('downloadChart').addEventListener('click', downloadChart);
    document.getElementById('downloadCSV').addEventListener('click', downloadFilteredCSV);
    document.getElementById('tableSearch').addEventListener('input', debounce(handleTableSearch, 300));
    document.getElementById('pageSize').addEventListener('change', handlePageSizeChange);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const newTheme = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    document.querySelector('.theme-icon').textContent = newTheme === 'dark' ? '🌙' : '☀️';
}

function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    document.getElementById('toastContainer').appendChild(toast);
    setTimeout(() => { toast.style.animation = 'slideIn 0.3s ease reverse'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ===== Parsing Functions =====
function parseNotebookJson(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const nb = JSON.parse(e.target.result);
                const tables = [], messages = [];
                nb.cells.forEach((cell, idx) => {
                    if (cell.outputs) {
                        cell.outputs.forEach(out => {
                            if (out.data && out.data['text/html']) {
                                const html = Array.isArray(out.data['text/html']) ? out.data['text/html'].join('') : out.data['text/html'];
                                const data = parseHTMLTable(html);
                                if (data) tables.push({ name: `Table from Cell ${idx + 1}`, rows: data });
                            }
                        });
                    }
                });
                resolve({ tables, messages });
            } catch (err) {
                reject(new Error(`Parse error: ${err.message}`));
            }
        };
        reader.readAsText(file);
    });
}

function parseHTMLTable(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const table = doc.querySelector('table');
    if (!table) return null;
    const rows = [], headerRow = table.querySelector('thead tr') || table.querySelector('tr');
    if (!headerRow) return null;
    const headers = Array.from(headerRow.querySelectorAll('th, td')).map(c => c.textContent.trim());
    const bodyRows = table.querySelectorAll('tbody tr');
    const dataRows = bodyRows.length > 0 ? bodyRows : table.querySelectorAll('tr');
    dataRows.forEach((row, idx) => {
        if (idx === 0 && !table.querySelector('thead')) return;
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length === 0) return;
        const rowData = {};
        cells.forEach((cell, i) => { rowData[headers[i] || `Col${i + 1}`] = cell.textContent.trim(); });
        rows.push(rowData);
    });
    return rows.length > 0 ? rows : null;
}

function parseCSV(text) {
    return new Promise((resolve, reject) => {
        Papa.parse(text, {
            header: true, dynamicTyping: false, skipEmptyLines: true,
            complete: (results) => resolve(results.data),
            error: (error) => reject(error)
        });
    });
}

// ===== File Handlers =====
async function handleNotebookUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
        showToast('Parsing notebook...', 'info');
        const result = await parseNotebookJson(file);
        if (result.tables.length === 0) { showToast('No tables found. Try CSV/XLSX.', 'warning'); return; }
        appState.availableTables = result.tables;
        if (result.tables.length === 1) {
            appState.selectedTable = result.tables[0];
            document.getElementById('loadDataBtn').disabled = false;
            showToast('Table found! Click Load Data.', 'success');
        } else {
            showTableSelector(result.tables);
        }
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
    }
}

async function handleCSVUpload(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    try {
        const tables = [];
        for (const file of files) {
            const text = await file.text();
            const rows = await parseCSV(text);
            tables.push({ name: file.name, rows: rows });
        }
        appState.availableTables = tables;
        if (tables.length === 1) {
            appState.selectedTable = tables[0];
            document.getElementById('loadDataBtn').disabled = false;
            showToast('CSV loaded!', 'success');
        } else {
            showTableSelector(tables);
        }
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
    }
}

async function handlePastedData() {
    const text = document.getElementById('pasteArea').value.trim();
    if (!text) { showToast('Paste some data first', 'warning'); return; }
    try {
        const rows = await parseCSV(text);
        if (rows.length === 0) { showToast('No data. Include header row.', 'warning'); return; }
        appState.availableTables = [{ name: 'Pasted Data', rows: rows }];
        appState.selectedTable = appState.availableTables[0];
        document.getElementById('pasteModal').classList.add('hidden');
        document.getElementById('loadDataBtn').disabled = false;
        showToast('Data pasted!', 'success');
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
    }
}

async function loadSampleData() {
    try {
        const rows = await parseCSV(SAMPLE_CSV);
        appState.availableTables = [{ name: 'Sample Superstore', rows: rows }];
        appState.selectedTable = appState.availableTables[0];
        await loadSelectedData();
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
    }
}

function showTableSelector(tables) {
    const container = document.getElementById('tableSelectorContainer');
    const optionsDiv = document.getElementById('tableOptions');
    optionsDiv.innerHTML = '';
    tables.forEach(table => {
        const option = document.createElement('div');
        option.className = 'table-option';
        option.innerHTML = `<div class="table-option-name">${table.name}</div>
            <div class="table-option-info">${table.rows.length} rows × ${Object.keys(table.rows[0] || {}).length} cols</div>`;
        option.addEventListener('click', () => {
            document.querySelectorAll('.table-option').forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');
            appState.selectedTable = table;
            document.getElementById('loadDataBtn').disabled = false;
        });
        optionsDiv.appendChild(option);
    });
    container.classList.remove('hidden');
}

async function loadSelectedData() {
    if (!appState.selectedTable) { showToast('Select a data source', 'warning'); return; }
    const btn = document.getElementById('loadDataBtn');
    const spinner = btn.querySelector('.spinner');
    const text = btn.querySelector('.btn-text');
    btn.disabled = true; spinner.classList.remove('hidden'); text.textContent = 'Loading...';
    try {
        let rows = appState.selectedTable.rows;
        if (rows.length > 50000 && confirm(`${rows.length.toLocaleString()} rows. Sample to 50K?`)) {
            rows = sampleArray(rows, 50000);
            showToast('Sampled to 50K rows', 'info');
        }
        appState.rawData = rows;
        appState.dataTypes = inferTypes(appState.rawData);
        appState.columnNames = Object.keys(appState.rawData[0] || {});
        appState.filteredData = [...appState.rawData];
        appState.currentData = [...appState.rawData];
        appState.filters = {}; appState.currentPage = 1; appState.searchTerm = '';
        document.getElementById('emptyState').style.display = 'none';
        buildFilters(); renderOverview(); renderDataTable(); renderCurrentChart();
        document.getElementById('filtersSidebar').classList.remove('hidden');
        document.getElementById('overviewSection').classList.remove('hidden');
        document.getElementById('exploreSection').classList.remove('hidden');
        document.getElementById('tableSection').classList.remove('hidden');
        appState.dataReadyCallbacks.forEach(cb => cb());
        showToast(`Loaded ${appState.rawData.length.toLocaleString()} rows!`, 'success');
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
    } finally {
        btn.disabled = false; spinner.classList.add('hidden'); text.textContent = 'Load Data';
    }
}

// ===== Type Inference =====
function inferTypes(rows) {
    if (rows.length === 0) return {};
    const types = {};
    Object.keys(rows[0]).forEach(col => {
        const values = rows.map(r => r[col]).filter(v => v !== null && v !== '' && v !== undefined);
        if (values.length === 0) { types[col] = 'text'; return; }
        const numCount = values.filter(v => !isNaN(parseFloat(v)) && isFinite(v)).length;
        if (numCount / values.length > 0.8) { types[col] = 'numeric'; return; }
        const dateCount = values.filter(v => dayjs(v, ['YYYY-MM-DD', 'MM/DD/YYYY', 'M/D/YYYY'], true).isValid()).length;
        if (dateCount / values.length > 0.8) { types[col] = 'date'; return; }
        const uniqueCount = new Set(values).size;
        if (uniqueCount <= Math.min(50, values.length * 0.2)) { types[col] = 'categorical'; return; }
        types[col] = 'text';
    });
    return types;
}

// ===== Continued in next comment =====
