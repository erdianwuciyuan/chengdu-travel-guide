(function() {
    'use strict';

    const ADMIN_PASSWORD = '12345678';
    let allData = [];
    let currentFilter = 'all';
    let currentSearch = '';
    let editingId = null;
    let deleteTargetId = null;

    // ========== Login ==========
    function initLogin() {
        if (sessionStorage.getItem('adminAuth') === '1') {
            unlockUI();
            reload();
            return;
        }

        const form = document.getElementById('loginForm');
        const input = document.getElementById('loginPassword');
        const error = document.getElementById('loginError');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (input.value === ADMIN_PASSWORD) {
                sessionStorage.setItem('adminAuth', '1');
                unlockUI();
                reload();
            } else {
                error.textContent = '密码错误，请重试';
                input.value = '';
                input.focus();
            }
        });

        input.addEventListener('input', () => { error.textContent = ''; });
    }

    function unlockUI() {
        document.getElementById('loginOverlay').style.display = 'none';
        document.getElementById('adminHeader').style.display = 'flex';
        document.getElementById('adminContainer').style.display = 'block';
    }

    // ========== API ==========
    async function fetchAll() {
        try {
            const res = await fetch('/api/attractions');
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || '加载失败');
            }
            return await res.json();
        } catch (err) {
            showToast(err.message, 'error');
            return [];
        }
    }

    async function createItem(data) {
        const res = await fetch('/api/attractions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || '创建失败');
        }
        return await res.json();
    }

    async function updateItem(id, data) {
        const res = await fetch(`/api/attractions/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || '更新失败');
        }
        return await res.json();
    }

    async function deleteItem(id) {
        const res = await fetch(`/api/attractions/${id}`, { method: 'DELETE' });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || '删除失败');
        }
        return await res.json();
    }

    // ========== Stats ==========
    function updateStats(data) {
        document.getElementById('statTotal').textContent = data.length;
        document.getElementById('statAttractions').textContent = data.filter(d => d.category === 'attraction').length;
        document.getElementById('statFood').textContent = data.filter(d => d.category === 'food').length;
        document.getElementById('statTransport').textContent = data.filter(d => d.category === 'transport').length;
    }

    // ========== Table Rendering ==========
    function getCategoryLabel(cat) {
        const m = { attraction: '景点', food: '美食', transport: '交通' };
        return m[cat] || cat;
    }

    function generateStars(rating) {
        const full = Math.floor(rating);
        const half = rating % 1 >= 0.5;
        let s = '';
        for (let i = 0; i < 5; i++) {
            if (i < full) s += '<i class="fas fa-star"></i>';
            else if (i === full && half) s += '<i class="fas fa-star-half-alt"></i>';
            else s += '<i class="far fa-star"></i>';
        }
        return s;
    }

    function renderTable(data) {
        const tbody = document.getElementById('tableBody');
        const filtered = data.filter(item => {
            const matchCat = currentFilter === 'all' || item.category === currentFilter;
            const matchSearch = !currentSearch ||
                item.name.toLowerCase().includes(currentSearch.toLowerCase()) ||
                (item.location && item.location.toLowerCase().includes(currentSearch.toLowerCase()));
            return matchCat && matchSearch;
        });

        document.getElementById('filteredCount').textContent = filtered.length;

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6">
                        <div class="empty-state">
                            <div class="empty-state-icon"><i class="fas fa-inbox"></i></div>
                            <h3>暂无数据</h3>
                            <p>尝试调整筛选条件或添加新内容</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered.map(item => `
            <tr data-id="${item.id}">
                <td>
                    <img class="table-image" src="${item.image_url || 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=80&h=50&fit=crop'}" alt="${item.name}" onerror="this.src='https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=80&h=50&fit=crop'">
                </td>
                <td>
                    <strong style="color: var(--color-dark);">${item.name}</strong>
                </td>
                <td>
                    <span class="table-category ${item.category}">${getCategoryLabel(item.category)}</span>
                </td>
                <td style="color: var(--color-light-text); font-size: 13px;">${item.location || '-'}</td>
                <td>
                    <div class="rating-display">
                        <span class="stars">${generateStars(item.rating)}</span>
                        <span style="color: var(--color-gold); font-weight: 600; margin-left: 4px;">${item.rating.toFixed(1)}</span>
                    </div>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="action-btn edit action-text-btn" title="编辑" data-id="${item.id}">
                            <i class="fas fa-pen"></i> 修改
                        </button>
                        <button class="action-btn delete" title="删除" data-id="${item.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        tbody.querySelectorAll('.action-btn.edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.id);
                openEditForm(id);
            });
        });

        tbody.querySelectorAll('.action-btn.delete').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.id);
                openConfirmModal(id);
            });
        });
    }

    // ========== Form Modal ==========
    function openAddForm() {
        editingId = null;
        document.getElementById('formTitle').textContent = '新增内容';
        document.getElementById('itemForm').reset();
        document.getElementById('itemId').value = '';
        document.getElementById('formModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function openEditForm(id) {
        const item = allData.find(d => d.id === id);
        if (!item) return;

        editingId = id;
        document.getElementById('formTitle').textContent = '编辑内容';
        document.getElementById('itemId').value = id;
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemCategory').value = item.category;
        document.getElementById('itemRating').value = item.rating;
        document.getElementById('itemLocation').value = item.location || '';
        document.getElementById('itemImage').value = item.image_url || '';
        document.getElementById('itemDescription').value = item.description || '';

        document.getElementById('formModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeFormModal() {
        document.getElementById('formModal').classList.remove('active');
        document.body.style.overflow = '';
        editingId = null;
    }

    function getFormData() {
        return {
            name: document.getElementById('itemName').value.trim(),
            category: document.getElementById('itemCategory').value,
            rating: parseFloat(document.getElementById('itemRating').value) || 0,
            location: document.getElementById('itemLocation').value.trim(),
            image_url: document.getElementById('itemImage').value.trim(),
            description: document.getElementById('itemDescription').value.trim()
        };
    }

    function validateForm(data) {
        if (!data.name) {
            showToast('请输入名称', 'error');
            return false;
        }
        if (!data.category) {
            showToast('请选择分类', 'error');
            return false;
        }
        if (data.rating < 0 || data.rating > 5) {
            showToast('评分需要在 0-5 之间', 'error');
            return false;
        }
        return true;
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        const data = getFormData();

        if (!validateForm(data)) return;

        try {
            if (editingId) {
                await updateItem(editingId, data);
                showToast('更新成功');
            } else {
                await createItem(data);
                showToast('新增成功');
            }
            closeFormModal();
            await reload();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    // ========== Confirm Modal ==========
    function openConfirmModal(id) {
        deleteTargetId = id;
        const item = allData.find(d => d.id === id);
        document.getElementById('confirmMessage').textContent =
            `确定要删除「${item ? item.name : ''}」吗？此操作无法撤销。`;
        document.getElementById('confirmModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeConfirmModal() {
        document.getElementById('confirmModal').classList.remove('active');
        document.body.style.overflow = '';
        deleteTargetId = null;
    }

    async function handleDelete() {
        if (!deleteTargetId) return;
        try {
            await deleteItem(deleteTargetId);
            showToast('删除成功');
            closeConfirmModal();
            await reload();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    // ========== Filters ==========
    function setupFilters() {
        document.getElementById('categoryFilter').addEventListener('change', (e) => {
            currentFilter = e.target.value;
            renderTable(allData);
        });

        document.getElementById('searchFilter').addEventListener('input', debounce((e) => {
            currentSearch = e.target.value.trim();
            renderTable(allData);
        }, 300));
    }

    // ========== Toast ==========
    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast${type === 'error' ? ' error' : ''}`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    function debounce(fn, delay) {
        let timer;
        return function(...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    // ========== Init ==========
    async function reload() {
        allData = await fetchAll();
        updateStats(allData);
        renderTable(allData);
    }

    function setupUI() {
        document.getElementById('addBtn').addEventListener('click', openAddForm);
        document.getElementById('formModalClose').addEventListener('click', closeFormModal);
        document.getElementById('formCancelBtn').addEventListener('click', closeFormModal);
        document.getElementById('itemForm').addEventListener('submit', handleFormSubmit);

        document.getElementById('confirmModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeConfirmModal();
        });
        document.getElementById('confirmCancelBtn').addEventListener('click', closeConfirmModal);
        document.getElementById('confirmOkBtn').addEventListener('click', handleDelete);

        document.getElementById('formModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeFormModal();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeFormModal();
                closeConfirmModal();
            }
        });

        setupFilters();
    }

    function init() {
        initLogin();
        setupUI();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
