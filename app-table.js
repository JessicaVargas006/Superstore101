// ===== app-table.js =====
// Table rendering, sorting, and pagination functions

/**
 * Sort rows by column
 * @param {Array} rows - Data rows
 * @param {string} col - Column to sort by
 * @param {string} dir - Direction ('asc' or 'desc')
 * @param {Object} types - Column type mapping
 * @returns {Array} Sorted rows
 */
function sortRows(rows, col, dir, types) {
    if (!rows || rows.length === 0 || !col) return rows;
    
    const sortedRows = [...rows];
    const type = types[col];
    
    sortedRows.sort((a, b) => {
        let valA = a[col];
        let valB = b[col];
        
        // Handle null/undefined
        if (valA === null || valA === undefined || valA === '') return 1;
        if (valB === null || valB === undefined || valB === '') return -1;
        
        // Sort based on type
        if (type === 'numeric') {
            valA = toNumberSafe(valA);
            valB = toNumberSafe(valB);
            if (isNaN(valA)) return 1;
            if (isNaN(valB)) return -1;
            return dir === 'asc' ? valA - valB : valB - valA;
        } else if (type === 'date') {
            const dateA = dayjs(valA);
            const dateB = dayjs(valB);
            if (!dateA.isValid()) return 1;
            if (!dateB.isValid()) return -1;
            return dir === 'asc' ? dateA.diff(dateB) : dateB.diff(dateA);
        } else {
            // Text/categorical - case-insensitive
            const strA = String(valA).toLowerCase();
            const strB = String(valB).toLowerCase();
            if (dir === 'asc') {
                return strA < strB ? -1 : strA > strB ? 1 : 0;
            } else {
                return strB < strA ? -1 : strB > strA ? 1 : 0;
            }
        }
    });
    
    return sortedRows;
}

/**
 * Render data table with sortable headers
 * @param {Object} params - Parameters object
 * @param {Array} params.rows - Data rows to display
 * @param {HTMLElement} params.container - Table container element
 * @param {number} params.page - Current page number
 * @param {number} params.pageSize - Rows per page
 * @param {Function} params.onSort - Callback when column header is clicked
 */
function renderTable({ rows, container, page, pageSize, onSort }) {
    if (!rows || rows.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--text-secondary);">No data to display</p>';
        return;
    }
    
    const { pageRows } = paginate(rows, page, pageSize);
    const columns = Object.keys(rows[0]);
    
    // Build table HTML
    let tableHTML = '<table class="data-table"><thead><tr>';
    
    // Create sortable headers
    columns.forEach(col => {
        const isSorted = appState.sortColumn === col;
        const indicator = isSorted ? (appState.sortDirection === 'asc' ? ' ▲' : ' ▼') : '';
        tableHTML += `<th data-col="${col}" class="sortable-header">${col}<span class="sort-indicator">${indicator}</span></th>`;
    });
    
    tableHTML += '</tr></thead><tbody>';
    
    // Add data rows
    pageRows.forEach(row => {
        tableHTML += '<tr>';
        columns.forEach(col => {
            let value = row[col];
            
            // Format based on type
            const type = appState.dataTypes[col];
            if (type === 'numeric' && value !== null && value !== undefined && value !== '') {
                const num = toNumberSafe(value);
                if (!isNaN(num)) {
                    value = num.toLocaleString(undefined, { maximumFractionDigits: 2 });
                }
            }
            
            // Truncate long text
            if (value && String(value).length > 50) {
                value = String(value).substring(0, 47) + '...';
            }
            
            tableHTML += `<td>${value !== null && value !== undefined ? value : ''}</td>`;
        });
        tableHTML += '</tr>';
    });
    
    tableHTML += '</tbody></table>';
    
    container.innerHTML = tableHTML;
    
    // Attach sort handlers to headers
    container.querySelectorAll('.sortable-header').forEach(header => {
        header.addEventListener('click', () => {
            const col = header.dataset.col;
            if (onSort) onSort(col);
        });
    });
}

/**
 * Render pagination controls
 * @param {Object} params - Parameters object
 * @param {number} params.page - Current page number
 * @param {number} params.totalPages - Total number of pages
 * @param {HTMLElement} params.container - Pagination container element (not used, updates DOM directly)
 * @param {Function} params.onPage - Callback when page is changed
 */
function renderPagination({ page, totalPages, onPage }) {
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    const pageInfo = document.getElementById('pageInfo');
    
    if (!prevBtn || !nextBtn || !pageInfo) return;
    
    // Update page info
    pageInfo.textContent = `Page ${page} of ${totalPages}`;
    
    // Update button states
    prevBtn.disabled = page <= 1;
    nextBtn.disabled = page >= totalPages;
    
    // Remove old listeners by cloning
    const newPrevBtn = prevBtn.cloneNode(true);
    const newNextBtn = nextBtn.cloneNode(true);
    prevBtn.parentNode.replaceChild(newPrevBtn, prevBtn);
    nextBtn.parentNode.replaceChild(newNextBtn, nextBtn);
    
    // Attach new listeners
    newPrevBtn.addEventListener('click', () => {
        if (page > 1 && onPage) onPage(page - 1);
    });
    
    newNextBtn.addEventListener('click', () => {
        if (page < totalPages && onPage) onPage(page + 1);
    });
}

/**
 * Handle table search functionality
 * @param {string} searchTerm - Search term
 */
function handleTableSearch(searchTerm) {
    appState.searchTerm = searchTerm.toLowerCase().trim();
    
    // Filter current data based on search term
    if (appState.searchTerm) {
        appState.currentData = appState.filteredData.filter(row => {
            return Object.values(row).some(val => 
                String(val).toLowerCase().includes(appState.searchTerm)
            );
        });
    } else {
        appState.currentData = [...appState.filteredData];
    }
    
    // Reset to page 1 after search
    appState.currentPage = 1;
    
    // Re-render table
    renderDataTable();
}

/**
 * Handle column sort
 * @param {string} col - Column to sort by
 */
function handleColumnSort(col) {
    if (appState.sortColumn === col) {
        // Toggle direction if same column
        appState.sortDirection = appState.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        // New column, default to ascending
        appState.sortColumn = col;
        appState.sortDirection = 'asc';
    }
    
    // Sort the current data
    appState.currentData = sortRows(
        appState.currentData, 
        appState.sortColumn, 
        appState.sortDirection,
        appState.dataTypes
    );
    
    // Re-render table
    renderDataTable();
}

/**
 * Complete table render (wrapper that handles both table and pagination)
 */
function renderDataTable() {
    const { pageRows, totalPages } = paginate(
        appState.currentData, 
        appState.currentPage, 
        appState.pageSize
    );
    
    renderTable({
        rows: appState.currentData,
        container: document.querySelector('#dataTable').parentElement,
        page: appState.currentPage,
        pageSize: appState.pageSize,
        onSort: handleColumnSort
    });
    
    renderPagination({
        page: appState.currentPage,
        totalPages: totalPages || 1,
        onPage: (newPage) => {
            appState.currentPage = newPage;
            renderDataTable();
        }
    });
}

/**
 * Handle page size change
 * @param {Event} e - Change event from page size select
 */
function handlePageSizeChange(e) {
    appState.pageSize = parseInt(e.target.value, 10);
    appState.currentPage = 1; // Reset to first page
    renderDataTable();
    saveStateToLocalStorage();
}

/**
 * Handle page change
 * @param {number} delta - Page change delta (-1 or +1)
 */
function changePage(delta) {
    const { totalPages } = paginate(appState.currentData, appState.currentPage, appState.pageSize);
    const newPage = appState.currentPage + delta;
    
    if (newPage >= 1 && newPage <= totalPages) {
        appState.currentPage = newPage;
        renderDataTable();
    }
}
