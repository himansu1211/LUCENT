import { escapeHtml, refreshIcons } from '../utils/dom.js';
import { renderEmptyState } from './empty-state.js';

export function renderDataTable(container, config) {
  const {
    columns,
    rows,
    searchPlaceholder = 'Search records...',
    filters = [],
    pageSize = 8,
    emptyState = {
      icon: 'inbox',
      title: 'No matching records',
      description: 'No records match your filters or none have been added yet.'
    },
    toolbarRightHtml = '',
    selectable = false,
    bulkActions = [],
    onBulkAction,
    onExportCsv,
    onRowAction
  } = config;

  const tableState = {
    search: '',
    filterValues: Object.fromEntries(filters.map((f) => [f.key, f.defaultValue || ''])),
    sortKey: '',
    sortDir: 'asc',
    page: 1,
    selectedIds: new Set()
  };

  function getVisibleRows() {
    let list = rows.slice();

    if (tableState.search.trim()) {
      const q = tableState.search.trim().toLowerCase();
      list = list.filter((row) => {
        if (typeof row._searchText === 'string') {
          return row._searchText.toLowerCase().includes(q);
        }
        return columns.some((c) => {
          const val = typeof c.sortValue === 'function' ? c.sortValue(row) : row[c.key];
          return val !== undefined && val !== null && String(val).toLowerCase().includes(q);
        });
      });
    }

    for (const f of filters) {
      const selected = tableState.filterValues[f.key];
      if (selected) {
        list = list.filter((row) => f.predicate(row, selected));
      }
    }

    if (tableState.sortKey) {
      const col = columns.find((c) => c.key === tableState.sortKey);
      list.sort((a, b) => {
        const av = col && col.sortValue ? col.sortValue(a) : a[tableState.sortKey];
        const bv = col && col.sortValue ? col.sortValue(b) : b[tableState.sortKey];
        const aStr = av === undefined || av === null ? '' : String(av).toLowerCase();
        const bStr = bv === undefined || bv === null ? '' : String(bv).toLowerCase();

        if (!Number.isNaN(Number(av)) && !Number.isNaN(Number(bv)) && av !== '' && bv !== '') {
          return tableState.sortDir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
        }
        return tableState.sortDir === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
      });
    }

    return list;
  }

  function render() {
    const validIds = new Set(rows.map((r) => r.id));
    for (const id of [...tableState.selectedIds]) {
      if (!validIds.has(id)) tableState.selectedIds.delete(id);
    }

    const filtered = getVisibleRows();
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (tableState.page > totalPages) tableState.page = totalPages;

    const start = (tableState.page - 1) * pageSize;
    const pageRows = filtered.slice(start, start + pageSize);
    const allPageSelected = selectable && pageRows.length > 0 && pageRows.every((r) => tableState.selectedIds.has(r.id));

    const filtersHtml = filters
      .map(
        (f) => `
      <select class="form-control" style="width:auto;min-width:140px" data-dt-filter="${escapeHtml(f.key)}" aria-label="${escapeHtml(f.label)}">
        <option value="">All ${escapeHtml(f.label)}</option>
        ${f.options
          .map(
            (opt) =>
              `<option value="${escapeHtml(opt.value)}" ${tableState.filterValues[f.key] === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
          )
          .join('')}
      </select>`
      )
      .join('');

    let bodyHtml = '';
    if (pageRows.length === 0) {
      bodyHtml = renderEmptyState(emptyState);
    } else {
      const checkAllTh = selectable
        ? `<th style="width:36px"><input type="checkbox" data-dt-select-all ${allPageSelected ? 'checked' : ''} aria-label="Select all on page"></th>`
        : '';

      const headerHtml = checkAllTh + columns
        .map((c) => {
          if (c.sortable) {
            let icon = 'arrow-up-down';
            if (tableState.sortKey === c.key) {
              icon = tableState.sortDir === 'asc' ? 'arrow-up' : 'arrow-down';
            }
            return `<th><button type="button" class="sort-btn" data-dt-sort="${escapeHtml(c.key)}">${escapeHtml(c.label)} <i data-lucide="${icon}"></i></button></th>`;
          }
          return `<th class="${c.align === 'right' ? 'text-right' : ''}">${escapeHtml(c.label)}</th>`;
        })
        .join('');

      const rowsHtml = pageRows
        .map((row) => {
          const checkTd = selectable
            ? `<td style="width:36px"><input type="checkbox" data-dt-row-sel="${escapeHtml(row.id)}" ${tableState.selectedIds.has(row.id) ? 'checked' : ''} aria-label="Select row"></td>`
            : '';
          return `
          <tr>
            ${checkTd}
            ${columns
              .map((c) => {
                const cell = c.render ? c.render(row) : escapeHtml(row[c.key] ?? '—');
                return `<td class="${c.align === 'right' ? 'text-right' : ''}">${cell}</td>`;
              })
              .join('')}
          </tr>`;
        })
        .join('');

      const fromCount = filtered.length === 0 ? 0 : start + 1;
      const toCount = Math.min(start + pageSize, filtered.length);

      bodyHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr>${headerHtml}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="pagination-bar">
          <span>Showing ${fromCount}–${toCount} of ${filtered.length} record${filtered.length === 1 ? '' : 's'}</span>
          <div class="pagination-controls">
            <button type="button" class="btn btn-secondary btn-xs" data-dt-page="prev" ${tableState.page <= 1 ? 'disabled' : ''}>Previous</button>
            <span>Page ${tableState.page} of ${totalPages}</span>
            <button type="button" class="btn btn-secondary btn-xs" data-dt-page="next" ${tableState.page >= totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      `;
    }

    const exportBtnHtml = typeof onExportCsv === 'function'
      ? `<button type="button" class="btn btn-secondary btn-sm" data-dt-export ${filtered.length === 0 ? 'disabled' : ''}>Export CSV</button>`
      : '';

    let bulkBarHtml = '';
    if (selectable && tableState.selectedIds.size > 0) {
      const bulkBtns = bulkActions
        .map((act) => `<button type="button" class="btn btn-secondary btn-xs" data-dt-bulk="${escapeHtml(act.key)}">${escapeHtml(act.label)}</button>`)
        .join('');
      bulkBarHtml = `
        <div class="alert alert-info" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <span><strong>${tableState.selectedIds.size}</strong> selected</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${bulkBtns}
            <button type="button" class="btn btn-ghost btn-xs" data-dt-clear-sel>Clear</button>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="table-toolbar">
        <div class="table-filters">
          <div class="table-search">
            <i data-lucide="search"></i>
            <input type="search" class="form-control" data-dt-search value="${escapeHtml(tableState.search)}" placeholder="${escapeHtml(searchPlaceholder)}" aria-label="${escapeHtml(searchPlaceholder)}">
          </div>
          ${filtersHtml}
        </div>
        <div class="table-filters">${exportBtnHtml}${toolbarRightHtml}</div>
      </div>
      ${bulkBarHtml}
      ${bodyHtml}
    `;

    refreshIcons(container);

    const searchInput = container.querySelector('[data-dt-search]');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        tableState.search = e.target.value;
        tableState.page = 1;
        render();
        // keep cursor in search input after re-render
        const nextInput = container.querySelector('[data-dt-search]');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(tableState.search.length, tableState.search.length);
        }
      });
    }

    container.querySelectorAll('[data-dt-filter]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        tableState.filterValues[e.target.dataset.dtFilter] = e.target.value;
        tableState.page = 1;
        render();
      });
    });

    container.querySelector('[data-dt-select-all]')?.addEventListener('change', (e) => {
      for (const r of pageRows) {
        if (e.target.checked) tableState.selectedIds.add(r.id);
        else tableState.selectedIds.delete(r.id);
      }
      render();
    });

    container.querySelectorAll('[data-dt-row-sel]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) tableState.selectedIds.add(cb.dataset.dtRowSel);
        else tableState.selectedIds.delete(cb.dataset.dtRowSel);
        render();
      });
    });

    container.querySelector('[data-dt-clear-sel]')?.addEventListener('click', () => {
      tableState.selectedIds.clear();
      render();
    });

    container.querySelectorAll('[data-dt-bulk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof onBulkAction === 'function') {
          onBulkAction(btn.dataset.dtBulk, Array.from(tableState.selectedIds), filtered);
        }
      });
    });

    container.querySelector('[data-dt-export]')?.addEventListener('click', () => {
      if (typeof onExportCsv === 'function') {
        onExportCsv(filtered);
      }
    });

    container.querySelectorAll('[data-dt-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.dtSort;
        if (tableState.sortKey === key) {
          tableState.sortDir = tableState.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          tableState.sortKey = key;
          tableState.sortDir = 'asc';
        }
        render();
      });
    });

    container.querySelectorAll('[data-dt-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.dtPage === 'prev' && tableState.page > 1) tableState.page -= 1;
        if (btn.dataset.dtPage === 'next' && tableState.page < totalPages) tableState.page += 1;
        render();
      });
    });

    if (typeof onRowAction === 'function') {
      container.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onRowAction(btn.dataset.action, btn.dataset.id, btn);
        });
      });
    }
  }

  render();
}
