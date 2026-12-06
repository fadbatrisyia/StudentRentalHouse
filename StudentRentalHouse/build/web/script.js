/**
 * Student Rental House Management System
 * Client-side page switching for SPA navigation.
 * Navigation: sidebar only (no top nav bar).
 */

/**
 * Authenticate user and transition to dashboard.
 */
function doLogin() {
    var usernameInput = document.querySelector('#page-login input[type="text"]');
    var passwordInput = document.querySelector('#page-login input[type="password"]');
    var errorEl = document.getElementById('login-error');

    var username = usernameInput ? usernameInput.value.trim() : '';
    var password = passwordInput ? passwordInput.value : '';

    var storedAdmin = sessionStorage.getItem('pwd_admin') || 'admin123';
    var storedStaff = sessionStorage.getItem('pwd_staff') || 'staff123';
    var authenticated = false;
    if (username === 'admin' && password === storedAdmin) authenticated = true;
    if (username === 'staff' && password === storedStaff) authenticated = true;

    if (authenticated) {
        errorEl.style.display = 'none';
        // Update sidebar user info
        var avatar = document.getElementById('sidebar-avatar');
        var sname  = document.getElementById('sidebar-name');
        var srole  = document.getElementById('sidebar-role');
        if (username === 'admin') {
            if (avatar) avatar.textContent = 'AD';
            if (sname)  sname.textContent  = 'Admin User';
            if (srole)  srole.textContent  = 'Administrator';
        } else {
            if (avatar) avatar.textContent = 'ST';
            if (sname)  sname.textContent  = 'Staff User';
            if (srole)  srole.textContent  = 'Staff';
        }
        switchPageByName('dashboard');
        updateDashboardStats();
        // Update welcome message
        var welcome = document.getElementById('dash-welcome');
        if (welcome) welcome.textContent = 'Welcome back, ' + (username === 'admin' ? 'Admin' : 'Staff') + ' — system overview';
    } else {
        errorEl.textContent = 'Invalid username or password.';
        errorEl.style.display = 'block';
    }
}

/**
 * Switch page by name. Sidebar links call this directly.
 * Pages: login, dashboard, house, tenant, complaint
 */
function switchPageByName(name) {
    document.querySelectorAll('.page').forEach(function(p) {
        p.classList.remove('active');
    });

    var page = document.getElementById('page-' + name);
    if (page) page.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Print/export the dashboard as a report.
 */
function exportReport() {
    window.print();
}

/**
 * Switch to House Management page and scroll to the add form.
 */
function newRecord() {
    switchPageByName('house');
    setTimeout(function() {
        var form = document.getElementById('house-form-card');
        if (form) form.scrollIntoView({ behavior: 'smooth' });
    }, 100);
}

/**
 * Change password from Settings page.
 */
function changePassword() {
    var cur = document.getElementById('settings-current-pwd');
    var nu  = document.getElementById('settings-new-pwd');
    var cf  = document.getElementById('settings-confirm-pwd');
    var msg = document.getElementById('settings-msg');

    var current = cur ? cur.value : '';
    var newPwd  = nu  ? nu.value  : '';
    var confirm = cf  ? cf.value  : '';

    if (!current || !newPwd || !confirm) {
        msg.style.color = '#dc2626';
        msg.textContent = 'All fields are required.';
        return;
    }
    if (newPwd !== confirm) {
        msg.style.color = '#dc2626';
        msg.textContent = 'New passwords do not match.';
        return;
    }
    if (newPwd.length < 6) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Password must be at least 6 characters.';
        return;
    }

    // Check current password — check stored override first, then defaults
    var storedAdmin = sessionStorage.getItem('pwd_admin') || 'admin123';
    var storedStaff = sessionStorage.getItem('pwd_staff') || 'staff123';
    if (current !== storedAdmin && current !== storedStaff) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Current password is incorrect.';
        return;
    }

    // Store the new password
    if (current === storedAdmin || current === 'admin123') {
        sessionStorage.setItem('pwd_admin', newPwd);
    } else {
        sessionStorage.setItem('pwd_staff', newPwd);
    }

    msg.style.color = '#16a34a';
    msg.textContent = 'Password updated successfully!';
    if (cur) cur.value = '';
    if (nu)  nu.value  = '';
    if (cf)  cf.value  = '';
}

// ─── Table filtering (House, Tenant, Complaint) ───
document.addEventListener('DOMContentLoaded', function() {
    // Wire up all filter-bar search inputs and dropdowns
    document.querySelectorAll('.filter-bar').forEach(function(bar) {
        var searchInput = bar.querySelector('.search-input');
        var select      = bar.querySelector('.form-select');
        var buttons     = bar.querySelectorAll('.filter-btn');

        if (searchInput) {
            searchInput.addEventListener('input', function() {
                applyFilters(bar);
            });
        }
        if (select) {
            select.addEventListener('change', function() {
                applyFilters(bar);
            });
        }
        buttons.forEach(function(btn) {
            btn.addEventListener('click', function() {
                // Toggle active class
                buttons.forEach(function(b) { b.classList.remove('active'); });
                btn.classList.add('active');
                applyFilters(bar);
            });
        });
    });

    // Allow Enter key to trigger login
    var pwdInput = document.querySelector('#page-login input[type="password"]');
    if (pwdInput) {
        pwdInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') doLogin();
        });
    }

    // ─── Pagination buttons ───
    var ROWS_PER_PAGE = 5;

    window.rebuildPaginationFor = function(pg) {
        var card = pg.closest('.card');
        if (!card) return;
        var tbody = card.querySelector('tbody');
        if (!tbody) return;
        var allRows = tbody.querySelectorAll('tr');
        var visibleRows = 0;
        allRows.forEach(function(r) { if (!r.classList.contains('filtered-out')) visibleRows++; });
        var totalPages = Math.ceil(visibleRows / ROWS_PER_PAGE) || 1;

        var existing = pg.querySelectorAll('.pg-num');
        existing.forEach(function(b) { b.remove(); });
        var arrowPrev = pg.querySelector('.pg-btn:first-child');
        var arrowNext = pg.querySelector('.pg-btn:last-child');

        for (var p = 1; p <= totalPages; p++) {
            var span = document.createElement('div');
            span.className = 'pg-btn pg-num' + (p === 1 ? ' active' : '');
            span.textContent = p;
            pg.insertBefore(span, arrowNext);
        }
        arrowPrev.style.display = totalPages <= 1 ? 'none' : '';
        arrowNext.style.display = totalPages <= 1 ? 'none' : '';
        goToPageFor(pg, 1);
    }

    window.goToPageFor = function(pg, pageNum) {
        var card = pg.closest('.card');
        if (!card) return;
        var tbody = card.querySelector('tbody');
        if (!tbody) return;
        var allRows = tbody.querySelectorAll('tr');
        var visibleRows = [];
        allRows.forEach(function(r) { if (!r.classList.contains('filtered-out')) visibleRows.push(r); });
        var totalPages = Math.ceil(visibleRows.length / ROWS_PER_PAGE) || 1;
        if (pageNum < 1) pageNum = 1;
        if (pageNum > totalPages) pageNum = totalPages;

        var start = (pageNum - 1) * ROWS_PER_PAGE;
        var end = Math.min(start + ROWS_PER_PAGE, visibleRows.length);

        allRows.forEach(function(r) { r.style.display = 'none'; });
        for (var i = start; i < end; i++) {
            visibleRows[i].style.display = '';
        }

        pg.querySelectorAll('.pg-num').forEach(function(b) { b.classList.remove('active'); });
        var btn = pg.querySelectorAll('.pg-num')[pageNum - 1];
        if (btn) btn.classList.add('active');

        var infoEl = card.querySelector('.table-info');
        if (infoEl) {
            infoEl.textContent = 'Showing ' + (start + 1) + ' - ' + end + ' of ' + visibleRows.length + ' records';
        }
    }

    document.querySelectorAll('.pagination').forEach(function(pg) {
        pg.addEventListener('click', function(e) {
            var btn = e.target.closest('.pg-btn');
            if (!btn) return;
            var isArrow = btn.querySelector('svg');
            var currentBtn = pg.querySelector('.pg-num.active');
            var curPage = currentBtn ? parseInt(currentBtn.textContent) : 1;

            if (isArrow) {
                var isPrev = btn === pg.querySelector('.pg-btn:first-child');
                goToPageFor(pg, isPrev ? curPage - 1 : curPage + 1);
            } else if (btn.classList.contains('pg-num')) {
                goToPageFor(pg, parseInt(btn.textContent));
            }
        });
        rebuildPaginationFor(pg);
    });
    document.querySelectorAll('tbody').forEach(function(tbody) {
        tbody.addEventListener('click', function(e) {
            var btn = e.target.closest('button');
            if (!btn) return;

            var row = btn.closest('tr');
            if (!row) return;

            // DELETE
            if (btn.classList.contains('btn-danger') || btn.textContent.trim() === 'Delete') {
                row.remove();
                var card = btn.closest('.card');
                if (card) {
                    var tbody = card.querySelector('tbody');
                    var infoEl = card.querySelector('.table-info');
                    if (tbody && infoEl) {
                        var total = tbody.querySelectorAll('tr').length;
                        infoEl.textContent = 'Showing 1 - ' + total + ' of ' + total + ' records';
                    }
                }
                // Rebuild pagination
                var pg = (card || btn.closest('.page')).querySelector('.pagination');
                if (pg) rebuildPaginationFor(pg);
                updateDashboardStats();
                // Log activity
                var idEl = row.querySelector('.id-label');
                var delId = idEl ? idEl.textContent.trim() : 'record';
                addActivity('Deleted <strong>' + delId + '</strong>', '#dc2626');
                return;
            }

            // RESOLVE (complaint)
            if (btn.textContent.trim() === 'Resolve') {
                var cells = row.querySelectorAll('td');
                if (cells.length >= 6) {
                    var badge = cells[5].querySelector('.badge');
                    if (badge) {
                        badge.className = 'badge badge-green';
                        badge.textContent = 'Resolved';
                    }
                }
                updateDashboardStats();
                var cidEl = row.querySelector('.id-label');
                var cid = cidEl ? cidEl.textContent.trim() : 'complaint';
                addActivity('Complaint <strong>' + cid + '</strong> resolved', 'var(--purple-500)');
                return;
            }

            // EDIT — populate the form
            if (btn.classList.contains('btn-warning') || btn.textContent.trim() === 'Edit') {
                var page = btn.closest('.page');
                if (!page) return;
                var pageId = page.id;
                var cells = row.querySelectorAll('td');

                if (pageId === 'page-house' && cells.length >= 6) {
                    // cells: [#, id, location, price, rooms, status, actions]
                    var idEl     = cells[1].querySelector('.id-label');
                    var locEl    = cells[2];
                    var priceEl  = cells[3];
                    var roomsEl  = cells[4];
                    var statusEl = cells[5].querySelector('.badge');
                    var loc   = locEl ? locEl.textContent.trim() : '';
                    var price = priceEl ? priceEl.textContent.replace('RM ', '').trim() : '';
                    var rooms = roomsEl ? roomsEl.textContent.trim() : '';
                    var status = statusEl ? statusEl.textContent.trim().toLowerCase() : 'available';
                    if (status === 'maintenance') status = 'maintenance';

                    var card = page.querySelector('.card');
                    if (card) {
                        var inps = card.querySelectorAll('input:not([disabled])');
                        var sels = card.querySelectorAll('select');
                        if (inps[0]) inps[0].value = loc;
                        if (inps[1]) inps[1].value = price;
                        if (inps[2]) inps[2].value = rooms;
                        if (sels[0]) sels[0].value = status;
                        card.scrollIntoView({ behavior: 'smooth' });
                    }
                }

                if (pageId === 'page-tenant' && cells.length >= 7) {
                    var nameEl  = cells[2];
                    var phoneEl = cells[3];
                    var matricEl= cells[4];
                    var houseEl = cells[5].querySelector('.badge');
                    var dateEl  = cells[6];
                    var name   = nameEl ? nameEl.textContent.trim() : '';
                    var phone  = phoneEl ? phoneEl.textContent.trim() : '';
                    var matric = matricEl ? matricEl.textContent.trim() : '';
                    var house  = houseEl ? houseEl.textContent.trim() : '';
                    var date   = dateEl ? dateEl.textContent.trim() : '';

                    var card = page.querySelector('.card');
                    if (card) {
                        var inps = card.querySelectorAll('input:not([disabled])');
                        var sels = card.querySelectorAll('select');
                        if (inps[0]) inps[0].value = name;
                        if (inps[1]) inps[1].value = phone;
                        if (inps[2]) inps[2].value = matric;
                        if (inps[3]) inps[3].value = ''; // date
                        if (inps[4]) inps[4].value = ''; // email
                        if (sels[0]) {
                            for (var i = 0; i < sels[0].options.length; i++) {
                                if (sels[0].options[i].text.indexOf(house) !== -1) {
                                    sels[0].selectedIndex = i; break;
                                }
                            }
                        }
                        card.scrollIntoView({ behavior: 'smooth' });
                    }
                }

                if (pageId === 'page-complaint' && cells.length >= 6) {
                    var descEl   = cells[2];
                    var reportedEl = cells[3];
                    var dateEl   = cells[4];
                    var statusEl = cells[5].querySelector('.badge');
                    var desc   = descEl ? descEl.querySelector('div') ? descEl.querySelector('div').textContent.trim() : descEl.textContent.trim() : '';
                    var reported = reportedEl ? reportedEl.textContent.trim().split('\n')[0].trim() : '';
                    var date   = dateEl ? dateEl.textContent.trim() : '';
                    var status = statusEl ? statusEl.textContent.trim() : 'Pending';

                    var card = page.querySelector('.card');
                    if (card) {
                        var inps = card.querySelectorAll('input:not([disabled])');
                        var sels = card.querySelectorAll('select');
                        var txts = card.querySelectorAll('textarea');
                        if (inps[0]) inps[0].value = ''; // date
                        if (sels[1]) {
                            for (var i = 0; i < sels[1].options.length; i++) {
                                if (sels[1].options[i].text === status) {
                                    sels[1].selectedIndex = i; break;
                                }
                            }
                        }
                        if (txts[0]) txts[0].value = desc;
                        card.scrollIntoView({ behavior: 'smooth' });
                    }
                }
            }
        });
    });
});

/**
 * Apply search + dropdown/filter-button filter to the table inside a filter-bar's card.
 */
function applyFilters(bar) {
    var card     = bar.closest('.card');
    if (!card) return;

    var searchEl = bar.querySelector('.search-input');
    var selectEl = bar.querySelector('.form-select');
    var activeBtn = bar.querySelector('.filter-btn.active');
    var tbody    = card.querySelector('tbody');
    var infoEl   = card.querySelector('.table-info');
    if (!tbody) return;

    var query  = searchEl ? searchEl.value.toLowerCase().trim() : '';
    // Dropdown takes priority; if no dropdown, use active filter button
    var filter = '';
    if (selectEl) {
        filter = selectEl.value.trim();
    } else if (activeBtn) {
        filter = activeBtn.textContent.trim();
    }

    // Determine which column the dropdown filters on
    var pageEl = bar.closest('.page');
    var pageId = pageEl ? pageEl.id : '';
    var filterCol = -1;
    if (pageId === 'page-house')      filterCol = 5; // Status column
    if (pageId === 'page-tenant')     filterCol = 5; // Assigned House column
    if (pageId === 'page-complaint')  filterCol = 5; // Status column

    var rows    = tbody.querySelectorAll('tr');
    var visible = 0;

    rows.forEach(function(row) {
        var text   = row.textContent.toLowerCase();
        var show   = true;

        if (query && text.indexOf(query) === -1) show = false;

        if (show && filter && filterCol >= 0 && !isAllFilter(filter)) {
            var cells = row.querySelectorAll('td');
            if (cells.length > filterCol) {
                var cellText = cells[filterCol].textContent.trim().toLowerCase();
                var fLower   = filter.toLowerCase();
                if (cellText.indexOf(fLower) === -1 && fLower.indexOf(cellText) === -1) {
                    show = false;
                }
            }
        }

        row.classList.toggle('filtered-out', !show);
        if (show) visible++;
    });

    // Rebuild pagination and go to page 1
    var pg = card.querySelector('.pagination');
    if (pg && typeof rebuildPaginationFor === 'function') {
        rebuildPaginationFor(pg);
    }

    if (infoEl) {
        infoEl.textContent = 'Showing ' + (visible > 0 ? 1 : 0) + ' - ' + visible + ' of ' + rows.length + ' records';
    }
}

/** Check if dropdown value means "show all" */
function isAllFilter(val) {
    return !val || val.toLowerCase().indexOf('all') === 0;
}

/** Clear all fields in the form card containing the given button. */
function clearForm(btn) {
    var card = btn.closest('.card');
    if (!card) return;
    var inputs  = card.querySelectorAll('input:not([disabled]):not([type="checkbox"])');
    var selects = card.querySelectorAll('select');
    var textareas = card.querySelectorAll('textarea');
    for (var i = 0; i < inputs.length; i++)  inputs[i].value = '';
    for (var i = 0; i < selects.length; i++) selects[i].selectedIndex = 0;
    for (var i = 0; i < textareas.length; i++) textareas[i].value = '';
}

/** Recalculate dashboard stats from live table data. */
function updateDashboardStats() {
    // --- House stats ---
    var houseRows = document.querySelectorAll('#page-house tbody tr');
    var totalHouses = houseRows.length;
    var occupied = 0, vacant = 0, maintenance = 0, totalRevenue = 0;

    houseRows.forEach(function(row) {
        var cells = row.querySelectorAll('td');
        if (cells.length >= 6) {
            var statusText = cells[5].textContent.trim().toLowerCase();
            if (statusText.indexOf('occupied') !== -1) occupied++;
            else if (statusText.indexOf('available') !== -1) vacant++;
            else if (statusText.indexOf('maintenance') !== -1) maintenance++;

            var priceText = cells[3].textContent.replace(/[^0-9]/g, '');
            var price = parseInt(priceText) || 0;
            if (statusText.indexOf('occupied') !== -1) totalRevenue += price;
        }
    });

    var el = document.getElementById('stat-total-houses');
    if (el) el.textContent = totalHouses;
    el = document.getElementById('stat-vacant-houses');
    if (el) el.textContent = vacant;

    // Occupancy bars
    el = document.getElementById('occ-occupied');
    if (el) el.textContent = occupied + ' / ' + totalHouses;
    el = document.getElementById('occ-vacant');
    if (el) el.textContent = vacant + ' / ' + totalHouses;
    el = document.getElementById('occ-maintenance');
    if (el) el.textContent = maintenance + ' / ' + totalHouses;

    var pctOcc = totalHouses > 0 ? Math.round((occupied / totalHouses) * 100) : 0;
    var pctVac = totalHouses > 0 ? Math.round((vacant / totalHouses) * 100) : 0;
    var pctMtn = totalHouses > 0 ? Math.round((maintenance / totalHouses) * 100) : 0;

    el = document.getElementById('occ-bar-vacant');
    if (el) el.style.width = pctVac + '%';
    el = document.getElementById('occ-bar-maintenance');
    if (el) el.style.width = pctMtn + '%';
    el = document.getElementById('occ-rate');
    if (el) el.textContent = pctOcc + '%';
    el = document.getElementById('occ-revenue');
    if (el) el.textContent = 'RM ' + totalRevenue.toLocaleString();
    el = document.getElementById('occ-avg');
    var avg = occupied > 0 ? Math.round(totalRevenue / occupied) : 0;
    if (el) el.textContent = 'RM ' + avg.toLocaleString();

    // --- Tenant stats ---
    var tenantRows = document.querySelectorAll('#page-tenant tbody tr');
    el = document.getElementById('stat-active-tenants');
    if (el) el.textContent = tenantRows.length;

    // --- Complaint stats ---
    var complaintRows = document.querySelectorAll('#page-complaint tbody tr');
    var openComplaints = 0;
    complaintRows.forEach(function(row) {
        var cells = row.querySelectorAll('td');
        if (cells.length >= 6) {
            var st = cells[5].textContent.trim().toLowerCase();
            if (st === 'pending' || st.indexOf('progress') !== -1) openComplaints++;
        }
    });
    el = document.getElementById('stat-open-complaints');
    if (el) el.textContent = openComplaints;

    // Stat change texts
    el = document.getElementById('stat-change-houses');
    if (el) el.textContent = totalHouses + ' total houses';
    el = document.getElementById('stat-change-vacant');
    if (el) el.textContent = vacant + ' available';
    el = document.getElementById('stat-change-tenants');
    if (el) el.textContent = tenantRows.length + ' active';
    el = document.getElementById('stat-change-complaints');
    if (el) el.textContent = openComplaints + ' pending review';

    // Complaint page topbar badge
    var pendingOnly = 0;
    complaintRows.forEach(function(row) {
        var cells = row.querySelectorAll('td');
        if (cells.length >= 6 && cells[5].textContent.trim().toLowerCase() === 'pending') pendingOnly++;
    });
    el = document.getElementById('complaint-pending-badge');
    if (el) el.textContent = pendingOnly + ' Pending';

    // Complaint status summary cards
    var cInProgress = 0, cResolved = 0;
    complaintRows.forEach(function(row) {
        var cells = row.querySelectorAll('td');
        if (cells.length >= 6) {
            var st = cells[5].textContent.trim().toLowerCase();
            if (st.indexOf('progress') !== -1) cInProgress++;
            if (st === 'resolved') cResolved++;
        }
    });
    el = document.getElementById('comp-count-pending');
    if (el) el.textContent = pendingOnly;
    el = document.getElementById('comp-count-progress');
    if (el) el.textContent = cInProgress;
    el = document.getElementById('comp-count-resolved');
    if (el) el.textContent = cResolved;

    // Populate dashboard mini tables
    populateMiniTable('dash-houses-tbody', '#page-house tbody tr', 4, function(row, cells) {
        return '<td><span class="id-label">' + cells[1].textContent.trim() + '</span></td>' +
               '<td>' + cells[2].textContent.trim() + '</td>' +
               '<td>' + cells[3].textContent.trim() + '</td>' +
               '<td>' + cells[5].textContent.trim() + '</td>';
    });
    populateMiniTable('dash-complaints-tbody', '#page-complaint tbody tr', 4, function(row, cells) {
        return '<td><span class="id-label">' + cells[1].textContent.trim() + '</span></td>' +
               '<td>' + cells[2].textContent.trim().substring(0, 40) + '</td>' +
               '<td>' + cells[4].textContent.trim() + '</td>' +
               '<td>' + cells[5].textContent.trim() + '</td>';
    });
}

function populateMiniTable(tbodyId, selector, limit, rowFn) {
    try {
        var tbody = document.getElementById(tbodyId);
        if (!tbody) return;
        var rows = document.querySelectorAll(selector);
        var html = '';
        var count = 0;
        rows.forEach(function(row) {
            if (count >= limit) return;
            var cells = row.querySelectorAll('td');
            if (cells.length >= 6) {
                html += '<tr>' + rowFn(row, cells) + '</tr>';
                count++;
            }
        });
        tbody.innerHTML = html;
    } catch(e) {}
}

/** Add an entry to the Recent Activity feed. */
function addActivity(text, dotColor) {
    var list = document.getElementById('activity-list');
    if (!list) return;
    var now = new Date();
    var timeStr = 'Today, ' + now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0') + ' ' + (now.getHours() >= 12 ? 'PM' : 'AM');
    var item = document.createElement('div');
    item.className = 'activity-item';
    item.innerHTML = '<div class="activity-dot" style="background:' + (dotColor || 'var(--purple-500)') + ';"></div>' +
        '<div><div class="activity-text">' + text + '</div><div class="activity-time">' + timeStr + '</div></div>';
    list.insertBefore(item, list.firstChild);
    // Keep max 10 items
    while (list.children.length > 10) list.removeChild(list.lastChild);
}

/** Update record counts on all tables after delete. */
function updateAllTableCounts() {
    document.querySelectorAll('.table-info').forEach(function(el) {
        var card = el.closest('.card');
        if (card) {
            var tbody = card.querySelector('tbody');
            if (tbody) {
                var total = tbody.querySelectorAll('tr').length;
                el.textContent = 'Showing 1 - ' + total + ' of ' + total + ' records';
            }
        }
    });
}

/**
 * Save a new record from a form (house, tenant, complaint).
 * Reads all inputs from the form card and appends a row to the table.
 */
function saveRecord(type) {
    var pageId = 'page-' + type;
    var page   = document.getElementById(pageId);
    if (!page) return;

    // Find the form card (the first .card with a form inside)
    var cards = page.querySelectorAll('.card');
    var formCard = null;
    for (var i = 0; i < cards.length; i++) {
        if (cards[i].querySelector('.form-grid, .form-group')) {
            formCard = cards[i];
            break;
        }
    }
    if (!formCard) return;

    // Read all form fields
    var inputs  = formCard.querySelectorAll('input:not([disabled]):not([type="checkbox"])');
    var selects = formCard.querySelectorAll('select');
    var textareas = formCard.querySelectorAll('textarea');
    var values = [];

    for (var i = 0; i < inputs.length; i++)  values.push(inputs[i].value.trim());
    for (var i = 0; i < selects.length; i++) values.push(selects[i].value.trim());
    for (var i = 0; i < textareas.length; i++) values.push(textareas[i].value.trim());

    // Validate — all required fields must be filled
    var allFilled = values.every(function(v) { return v !== ''; });
    if (!allFilled) {
        alert('Please fill in all required fields.');
        return;
    }

    // Find the table to add to
    var tableCard = null;
    for (var i = 0; i < cards.length; i++) {
        if (cards[i].querySelector('table') && cards[i] !== formCard) {
            tableCard = cards[i];
            break;
        }
    }
    if (!tableCard) return;

    var tbody = tableCard.querySelector('tbody');
    if (!tbody) return;

    // Generate ID
    var rowCount = tbody.querySelectorAll('tr').length + 1;
    var prefix = type === 'house' ? 'H-' : type === 'tenant' ? 'T-' : 'C-';
    var newId  = prefix + String(rowCount).padStart(3, '0');

    // Build table row
    var tr = document.createElement('tr');
    var now = new Date();
    var dateStr = now.getDate() + ' ' + now.toLocaleString('en-US', { month: 'short' }) + ' ' + now.getFullYear();

    if (type === 'house') {
        // values: [location, price, rooms, status]
        var statusBadge = values[3] === 'available' ? 'badge-green' : values[3] === 'occupied' ? 'badge-purple' : 'badge-yellow';
        var statusLabel = values[3] === 'available' ? 'Available' : values[3] === 'occupied' ? 'Occupied' : 'Maintenance';
        tr.innerHTML = '<td style="color:var(--gray-400);font-size:12px;">' + rowCount + '</td>' +
            '<td><span class="id-label">' + newId + '</span></td>' +
            '<td>' + values[0] + '</td>' +
            '<td style="font-weight:600;color:var(--green-700);">RM ' + values[1] + '</td>' +
            '<td>' + (values[2] || '-') + '</td>' +
            '<td><span class="badge ' + statusBadge + '">' + statusLabel + '</span></td>' +
            '<td><div class="actions-cell"><button class="topbar-btn btn-warning btn-sm">Edit</button><button class="topbar-btn btn-danger btn-sm">Delete</button></div></td>';
    } else if (type === 'tenant') {
        // values: [name, phone, studentId, moveInDate, email, assignedHouse, gender]
        tr.innerHTML = '<td style="color:var(--gray-400);font-size:12px;">' + rowCount + '</td>' +
            '<td><span class="id-label">' + newId + '</span></td>' +
            '<td style="font-weight:600;color:var(--gray-800);">' + values[0] + '</td>' +
            '<td>' + values[1] + '</td>' +
            '<td style="font-size:11px;color:var(--gray-400);">' + (values[2] || '-') + '</td>' +
            '<td><span class="badge badge-purple">' + (values[5] || '-') + '</span></td>' +
            '<td style="font-size:12px;color:var(--gray-500);">' + (values[3] || dateStr) + '</td>' +
            '<td><div class="actions-cell"><button class="topbar-btn btn-warning btn-sm">Edit</button><button class="topbar-btn btn-danger btn-sm">Delete</button></div></td>';
    } else if (type === 'complaint') {
        // values: [date, reportedBy, status, description]
        var cStatus = values[2] || 'Pending';
        var cBadge  = cStatus === 'Pending' ? 'badge-red' : cStatus === 'In Progress' ? 'badge-yellow' : 'badge-green';
        tr.innerHTML = '<td style="color:var(--gray-400);font-size:12px;">' + rowCount + '</td>' +
            '<td><span class="id-label">' + newId + '</span></td>' +
            '<td style="max-width:200px;"><div style="font-weight:500;color:var(--gray-800);">' + values[3] + '</div><div style="font-size:11px;color:var(--gray-400);">Submitted via form</div></td>' +
            '<td><div style="font-weight:600;font-size:12px;color:var(--purple-700);">' + (values[1] || '-') + '</div><div style="font-size:10px;color:var(--gray-400);">-</div></td>' +
            '<td style="font-size:12px;color:var(--gray-500);">' + (values[0] || dateStr) + '</td>' +
            '<td><span class="badge ' + cBadge + '">' + cStatus + '</span></td>' +
            '<td><div class="actions-cell"><button class="topbar-btn btn-green btn-sm">Resolve</button><button class="topbar-btn btn-warning btn-sm">Edit</button><button class="topbar-btn btn-danger btn-sm">Delete</button></div></td>';
    }

    tbody.appendChild(tr);

    // Update table info count
    var infoEl = tableCard.querySelector('.table-info');
    if (infoEl) {
        var total = tbody.querySelectorAll('tr').length;
        infoEl.textContent = 'Showing 1 - ' + total + ' of ' + total + ' records';
    }

    // Clear form
    for (var i = 0; i < inputs.length; i++)  inputs[i].value = '';
    for (var i = 0; i < selects.length; i++) selects[i].selectedIndex = 0;
    for (var i = 0; i < textareas.length; i++) textareas[i].value = '';

    // Scroll to the new row
    tr.scrollIntoView({ behavior: 'smooth', block: 'center' });
    tr.style.background = '#f0fdf4';
    setTimeout(function() { tr.style.background = ''; }, 2000);

    // Rebuild pagination
    var pg = tableCard.querySelector('.pagination');
    if (pg) rebuildPaginationFor(pg);
    updateDashboardStats();
    if (type === 'house') addActivity('House <strong>' + newId + '</strong> added', 'var(--green-500)');
    if (type === 'tenant') addActivity('Tenant <strong>' + newId + '</strong> registered', 'var(--green-500)');
    if (type === 'complaint') addActivity('New complaint <strong>' + newId + '</strong> submitted', '#dc2626');
}

// ─── Filter-button interactivity ───
