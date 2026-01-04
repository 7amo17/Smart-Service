// متغيرات التخزين
let products = JSON.parse(localStorage.getItem('construction_products')) || [];
let additions = JSON.parse(localStorage.getItem('construction_additions')) || [];
let withdrawals = JSON.parse(localStorage.getItem('construction_withdrawals')) || [];
let users = JSON.parse(localStorage.getItem('construction_users')) || [
    { username: 'hamo', password: '205347', storageUnit: 'المخزن الرئيسي', isAdmin: true, registrationDate: new Date().toLocaleDateString('ar-EG') }
];
let storages = JSON.parse(localStorage.getItem('construction_storages')) || [
    { id: 1, name: 'المخزن الرئيسي', location: 'المقر الرئيسي', manager: 'مدير النظام', phone: '01000000000' },
    { id: 2, name: 'مخزن أكتوبر', location: 'مدينة 6 أكتوبر', manager: 'مسؤول أكتوبر', phone: '01111111111' },
    { id: 3, name: 'بني سويف', location: 'محافظة بني سويف', manager: 'مسؤول بني سويف', phone: '01222222222' }
];

// معلومات المستخدم الحالي
let currentUser = null;

// متغيرات للحذف
let itemToDelete = null;
let itemTypeToDelete = null;
let userToEdit = null;

// تهيئة النظام
function initSystem() {
    // تعيين تاريخ اليوم كقيمة افتراضية لحقول التاريخ
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('addDate').value = today;
    document.getElementById('withdrawDate').value = today;
    
    // تحديث الإحصائيات
    updateStats();
    
    // تحميل البيانات
    loadProducts();
    loadAdditions();
    loadWithdrawals();
    loadUsers();
    loadStorages();
    updateInventory();
    updateLastTransactions();
    
    // ملء قوائم المنتجات في نماذج الإضافة والصرف
    populateProductSelects();
    populateStorageSelects();
    
    // ملء قائمة المخازن في قسم التقارير
    populateReportStorageSelect();
    
    // عرض اسم المستخدم ووحدة التخزين
    document.getElementById('userDisplayName').textContent = currentUser.username;
    document.getElementById('storageUnitName').textContent = `المخزن: ${currentUser.storageUnit}`;
    
    // التحقق من صلاحية المدير
    if (currentUser.isAdmin) {
        document.getElementById('adminBadge').classList.remove('hidden');
    }
    
    // إظهار أو إخفاء أزرار المدير
    toggleAdminFeatures();
}

// إظهار أو إخفاء ميزات المدير
function toggleAdminFeatures() {
    const isAdmin = currentUser.isAdmin;
    
    // تبويب إدارة المخازن
    if (!isAdmin) {
        document.getElementById('storageTab').style.display = 'none';
    }
    
    // تبويب إدارة المستخدمين
    if (!isAdmin) {
        const usersTab = document.querySelector('.tab[onclick="openTab(\'users\')"]');
        if (usersTab) usersTab.style.display = 'none';
    }
    
    // إظهار خيار منح صلاحيات المدير للمديرين فقط
    if (isAdmin) {
        document.getElementById('adminCheckboxContainer').style.display = 'block';
    }
}

// تحديث الإحصائيات
function updateStats() {
    document.getElementById('totalProducts').textContent = products.length;
    
    const totalAdditions = additions.reduce((sum, addition) => sum + addition.quantity, 0);
    document.getElementById('totalAdditions').textContent = totalAdditions;
    
    const totalWithdrawals = withdrawals.reduce((sum, withdrawal) => sum + withdrawal.quantity, 0);
    document.getElementById('totalWithdrawals').textContent = totalWithdrawals;
    
    // حساب المواد المنخفضة
    const lowStockCount = products.filter(product => {
        const additionsTotal = additions
            .filter(a => a.product === product.name)
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name)
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        return remaining <= product.minStock;
    }).length;
    
    document.getElementById('lowStock').textContent = lowStockCount;
}

// تحميل المواد
function loadProducts() {
    const productsList = document.getElementById('productsList');
    productsList.innerHTML = '';
    
    if (products.length === 0) {
        productsList.innerHTML = '<tr><td colspan="6" style="text-align: center;">لا توجد مواد مسجلة</td></tr>';
        return;
    }
    
    products.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.name}</td>
            <td>${product.unit}</td>
            <td>${product.category}</td>
            <td>${product.minStock}</td>
            <td>${product.notes || '-'}</td>
            <td class="action-buttons">
                <button class="btn btn-edit btn-sm" onclick="editProduct(${product.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="confirmDelete(${product.id}, 'product')"><i class="fas fa-trash"></i></button>
            </td>
        `;
        productsList.appendChild(row);
    });
}

// تحميل الإضافات
function loadAdditions() {
    const additionsList = document.getElementById('additionsList');
    additionsList.innerHTML = '';
    
    if (additions.length === 0) {
        additionsList.innerHTML = '<tr><td colspan="8" style="text-align: center;">لا توجد إضافات مسجلة</td></tr>';
        return;
    }
    
    // ترتيب الإضافات من الأحدث إلى الأقدم
    const sortedAdditions = [...additions].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedAdditions.forEach(addition => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${addition.date}</td>
            <td><span class="storage-badge">${addition.storage}</span></td>
            <td>${addition.product}</td>
            <td>${addition.quantity}</td>
            <td>${addition.price}</td>
            <td>${addition.quantity * addition.price}</td>
            <td>${addition.supplier}</td>
            <td class="action-buttons">
                <button class="btn btn-edit btn-sm" onclick="editAddition(${addition.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="confirmDelete(${addition.id}, 'addition')"><i class="fas fa-trash"></i></button>
            </td>
        `;
        additionsList.appendChild(row);
    });
}

// تحميل الصرف
function loadWithdrawals() {
    const withdrawalsList = document.getElementById('withdrawalsList');
    withdrawalsList.innerHTML = '';
    
    if (withdrawals.length === 0) {
        withdrawalsList.innerHTML = '<tr><td colspan="7" style="text-align: center;">لا توجد عمليات صرف مسجلة</td></tr>';
        return;
    }
    
    // ترتيب الصرف من الأحدث إلى الأقدم
    const sortedWithdrawals = [...withdrawals].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedWithdrawals.forEach(withdrawal => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${withdrawal.date}</td>
            <td><span class="storage-badge">${withdrawal.storage}</span></td>
            <td>${withdrawal.product}</td>
            <td>${withdrawal.quantity}</td>
            <td>${withdrawal.receiver}</td>
            <td>${withdrawal.doc || '-'}</td>
            <td class="action-buttons">
                <button class="btn btn-edit btn-sm" onclick="editWithdrawal(${withdrawal.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="confirmDelete(${withdrawal.id}, 'withdrawal')"><i class="fas fa-trash"></i></button>
            </td>
        `;
        withdrawalsList.appendChild(row);
    });
}

// تحميل المستخدمين
function loadUsers() {
    const usersList = document.getElementById('usersList');
    usersList.innerHTML = '';
    
    if (users.length === 0) {
        usersList.innerHTML = '<tr><td colspan="5" style="text-align: center;">لا يوجد مستخدمون مسجلون</td></tr>';
        return;
    }
    
    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${user.username} ${user.isAdmin ? '<span class="admin-badge">مدير</span>' : ''}</td>
            <td>${user.storageUnit}</td>
            <td>${user.isAdmin ? 'نعم' : 'لا'}</td>
            <td>${user.registrationDate || 'غير معروف'}</td>
            <td class="action-buttons">
                ${user.username !== currentUser.username ? `
                    <button class="btn btn-admin btn-sm" onclick="editUserPermission('${user.username}')"><i class="fas fa-user-cog"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="confirmDeleteUser('${user.username}')"><i class="fas fa-trash"></i></button>
                ` : ''}
            </td>
        `;
        usersList.appendChild(row);
    });
}

// تحميل المخازن
function loadStorages() {
    const storageList = document.getElementById('storageList');
    const storageSelect = document.getElementById('storageUnit');
    const addStorageSelect = document.getElementById('addStorage');
    const withdrawStorageSelect = document.getElementById('withdrawStorage');
    const inventoryStorageSelect = document.getElementById('inventoryStorage');
    const newStorageUnitSelect = document.getElementById('newStorageUnit');
    
    // تفريغ القوائم
    storageList.innerHTML = '';
    storageSelect.innerHTML = '';
    addStorageSelect.innerHTML = '';
    withdrawStorageSelect.innerHTML = '';
    inventoryStorageSelect.innerHTML = '';
    newStorageUnitSelect.innerHTML = '';
    
    if (storages.length === 0) {
        storageList.innerHTML = '<tr><td colspan="5" style="text-align: center;">لا توجد مخازن مسجلة</td></tr>';
        
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'لا توجد مخازن مسجلة';
        storageSelect.appendChild(option);
        return;
    }
    
    // ملء قائمة المخازن
    storages.forEach(storage => {
        // قائمة العرض
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${storage.name}</td>
            <td>${storage.location}</td>
            <td>${storage.manager}</td>
            <td>${storage.phone}</td>
            <td class="action-buttons">
                <button class="btn btn-edit btn-sm" onclick="editStorage(${storage.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="confirmDeleteStorage(${storage.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        storageList.appendChild(row);
        
        // القوائم المنسدلة
        const option = document.createElement('option');
        option.value = storage.name;
        option.textContent = storage.name;
        
        storageSelect.appendChild(option.cloneNode(true));
        addStorageSelect.appendChild(option.cloneNode(true));
        withdrawStorageSelect.appendChild(option.cloneNode(true));
        inventoryStorageSelect.appendChild(option.cloneNode(true));
        newStorageUnitSelect.appendChild(option.cloneNode(true));
    });
}

// تحديث المخزون
function updateInventory() {
    const inventorySummary = document.getElementById('inventorySummary');
    const lowStockItems = document.getElementById('lowStockItems');
    const selectedStorage = document.getElementById('inventoryStorage').value;
    
    inventorySummary.innerHTML = '';
    lowStockItems.innerHTML = '';
    
    if (products.length === 0) {
        inventorySummary.innerHTML = '<tr><td colspan="6" style="text-align: center;">لا توجد مواد مسجلة</td></tr>';
        lowStockItems.innerHTML = '<tr><td colspan="4" style="text-align: center;">لا توجد مواد منخفضة</td></tr>';
        return;
    }
    
    products.forEach(product => {
        const additionsTotal = additions
            .filter(a => a.product === product.name && (selectedStorage === '' || a.storage === selectedStorage))
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name && (selectedStorage === '' || w.storage === selectedStorage))
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        
        let status = 'status-good';
        let statusText = 'جيد';
        
        if (remaining <= 0) {
            status = 'status-danger';
            statusText = 'نفذ';
        } else if (remaining <= product.minStock) {
            status = 'status-warning';
            statusText = 'منخفض';
        }
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.name}</td>
            <td>${additionsTotal}</td>
            <td>${withdrawalsTotal}</td>
            <td>${remaining}</td>
            <td>${product.minStock}</td>
            <td class="${status}">${statusText}</td>
        `;
        inventorySummary.appendChild(row);
        
        // إضافة إلى قائمة المواد المنخفضة إذا لزم الأمر
        if (remaining <= product.minStock) {
            const lowStockRow = document.createElement('tr');
            lowStockRow.innerHTML = `
                <td>${product.name}</td>
                <td>${remaining}</td>
                <td>${product.minStock}</td>
                <td class="status-danger">${remaining <= 0 ? 'نفذ' : 'أطلب توريد'}</td>
            `;
            lowStockItems.appendChild(lowStockRow);
        }
    });
    
    if (lowStockItems.innerHTML === '') {
        lowStockItems.innerHTML = '<tr><td colspan="4" style="text-align: center;">لا توجد مواد منخفضة</td></tr>';
    }
}

// تحديث آخر الحركات
function updateLastTransactions() {
    const lastTransactions = document.getElementById('lastTransactions');
    lastTransactions.innerHTML = '';
    
    // جمع جميع الحركات (إضافات وصرف)
    const allTransactions = [
        ...additions.map(a => ({ ...a, type: 'إضافة', date: a.date })),
        ...withdrawals.map(w => ({ ...w, type: 'صرف', date: w.date }))
    ];
    
    // ترتيب من الأحدث إلى الأقدم
    allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // أخذ آخر 5 حركات
    const recentTransactions = allTransactions.slice(0, 5);
    
    if (recentTransactions.length === 0) {
        lastTransactions.innerHTML = '<tr><td colspan="6" style="text-align: center;">لا توجد حركات مسجلة</td></tr>';
        return;
    }
    
    recentTransactions.forEach(transaction => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${transaction.date}</td>
            <td>${transaction.type}</td>
            <td>${transaction.product}</td>
            <td>${transaction.quantity}</td>
            <td><span class="storage-badge">${transaction.storage}</span></td>
            <td class="action-buttons">
                <button class="btn btn-edit btn-sm" onclick="editTransaction(${transaction.id}, '${transaction.type === 'إضافة' ? 'addition' : 'withdrawal'}')"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="confirmDelete(${transaction.id}, '${transaction.type === 'إضافة' ? 'addition' : 'withdrawal'}')"><i class="fas fa-trash"></i></button>
            </td>
        `;
        lastTransactions.appendChild(row);
    });
}

// ملء قوائم المنتجات في النماذج
function populateProductSelects() {
    const addProductSelect = document.getElementById('addProduct');
    const withdrawProductSelect = document.getElementById('withdrawProduct');
    
    addProductSelect.innerHTML = '';
    withdrawProductSelect.innerHTML = '';
    
    if (products.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'لا توجد مواد مسجلة';
        addProductSelect.appendChild(option);
        withdrawProductSelect.appendChild(option.cloneNode(true));
        return;
    }
    
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.name;
        option.textContent = product.name;
        addProductSelect.appendChild(option);
        withdrawProductSelect.appendChild(option.cloneNode(true));
    });
}

// ملء قوائم المخازن في النماذج
function populateStorageSelects() {
    const storageSelect = document.getElementById('storageUnit');
    const addStorageSelect = document.getElementById('addStorage');
    const withdrawStorageSelect = document.getElementById('withdrawStorage');
    const inventoryStorageSelect = document.getElementById('inventoryStorage');
    const newStorageUnitSelect = document.getElementById('newStorageUnit');
    
    // تفريغ القوائم
    storageSelect.innerHTML = '';
    addStorageSelect.innerHTML = '';
    withdrawStorageSelect.innerHTML = '';
    inventoryStorageSelect.innerHTML = '';
    newStorageUnitSelect.innerHTML = '';
    
    if (storages.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'لا توجد مخازن مسجلة';
        storageSelect.appendChild(option);
        return;
    }
    
    // ملء القوائم
    storages.forEach(storage => {
        const option = document.createElement('option');
        option.value = storage.name;
        option.textContent = storage.name;
        
        storageSelect.appendChild(option.cloneNode(true));
        addStorageSelect.appendChild(option.cloneNode(true));
        withdrawStorageSelect.appendChild(option.cloneNode(true));
        inventoryStorageSelect.appendChild(option.cloneNode(true));
        newStorageUnitSelect.appendChild(option.cloneNode(true));
    });
    
    // تعيين المخزن الافتراضي للمستخدم الحالي
    if (currentUser.storageUnit) {
        storageSelect.value = currentUser.storageUnit;
    }
}

// ملء قائمة المخازن في قسم التقارير
function populateReportStorageSelect() {
    const reportStorageSelect = document.getElementById('reportStorage');
    reportStorageSelect.innerHTML = '<option value="">جميع المخازن</option>';
    
    storages.forEach(storage => {
        const option = document.createElement('option');
        option.value = storage.name;
        option.textContent = storage.name;
        reportStorageSelect.appendChild(option);
    });
}

// إضافة مادة جديدة
function addProduct() {
    const name = document.getElementById('productName').value.trim();
    const unit = document.getElementById('productUnit').value;
    const minStock = parseInt(document.getElementById('productMinStock').value);
    const category = document.getElementById('productCategory').value;
    const notes = document.getElementById('productNotes').value.trim();
    
    if (!name || isNaN(minStock) || minStock < 0) {
        alert('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
        return;
    }
    
    // التأكد من أن الاسم غير مكرر
    if (products.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        alert('هذه المادة مسجلة مسبقاً');
        return;
    }
    
    const newProduct = {
        id: Date.now(), // استخدام الطابع الزمني كمعرف فريد
        name,
        unit,
        minStock,
        category,
        notes
    };
    
    products.push(newProduct);
    saveData();
    
    // إعادة تعيين الحقول
    document.getElementById('productName').value = '';
    document.getElementById('productMinStock').value = '';
    document.getElementById('productNotes').value = '';
    
    // تحديث الواجهة
    loadProducts();
    populateProductSelects();
    updateStats();
    updateInventory();
    
    alert('تمت إضافة المادة بنجاح!');
}

// إضافة حركة إضافة
function addAddition() {
    const date = document.getElementById('addDate').value;
    const storage = document.getElementById('addStorage').value;
    const product = document.getElementById('addProduct').value;
    const quantity = parseInt(document.getElementById('addQuantity').value);
    const price = parseFloat(document.getElementById('addPrice').value);
    const supplier = document.getElementById('addSupplier').value.trim();
    const doc = document.getElementById('addDoc').value.trim();
    
    if (!date || !storage || !product || isNaN(quantity) || quantity <= 0 || isNaN(price) || price < 0 || !supplier) {
        alert('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
        return;
    }
    
    const newAddition = {
        id: Date.now(),
        date,
        storage,
        product,
        quantity,
        price,
        supplier,
        doc: doc || '-'
    };
    
    additions.push(newAddition);
    saveData();
    
    // إعادة تعيين الحقول
    document.getElementById('addQuantity').value = '';
    document.getElementById('addPrice').value = '';
    document.getElementById('addSupplier').value = '';
    document.getElementById('addDoc').value = '';
    
    // تحديث الواجهة
    loadAdditions();
    updateStats();
    updateInventory();
    updateLastTransactions();
    
    alert('تم تسجيل الإضافة بنجاح!');
}

// إضافة حركة صرف
function addWithdrawal() {
    const date = document.getElementById('withdrawDate').value;
    const storage = document.getElementById('withdrawStorage').value;
    const product = document.getElementById('withdrawProduct').value;
    const quantity = parseInt(document.getElementById('withdrawQuantity').value);
    const receiver = document.getElementById('withdrawReceiver').value.trim();
    const doc = document.getElementById('withdrawDoc').value.trim();
    
    if (!date || !storage || !product || isNaN(quantity) || quantity <= 0 || !receiver) {
        alert('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
        return;
    }
    
    // التحقق من وجود كمية كافية في المخزون
    const additionsTotal = additions
        .filter(a => a.product === product && a.storage === storage)
        .reduce((sum, a) => sum + a.quantity, 0);
    
    const withdrawalsTotal = withdrawals
        .filter(w => w.product === product && w.storage === storage)
        .reduce((sum, w) => sum + w.quantity, 0);
    
    const remaining = additionsTotal - withdrawalsTotal;
    
    if (quantity > remaining) {
        alert(`الكمية المطلوبة (${quantity}) تتجاوز الكمية المتاحة (${remaining}) في المخزن المحدد`);
        return;
    }
    
    const newWithdrawal = {
        id: Date.now(),
        date,
        storage,
        product,
        quantity,
        receiver,
        doc: doc || '-'
    };
    
    withdrawals.push(newWithdrawal);
    saveData();
    
    // إعادة تعيين الحقول
    document.getElementById('withdrawQuantity').value = '';
    document.getElementById('withdrawReceiver').value = '';
    document.getElementById('withdrawDoc').value = '';
    
    // تحديث الواجهة
    loadWithdrawals();
    updateStats();
    updateInventory();
    updateLastTransactions();
    
    alert('تم تسجيل الصرف بنجاح!');
}

// إضافة مخزن جديد
function addStorage() {
    const name = document.getElementById('storageName').value.trim();
    const location = document.getElementById('storageLocation').value.trim();
    const manager = document.getElementById('storageManager').value.trim();
    const phone = document.getElementById('storagePhone').value.trim();
    
    if (!name || !location || !manager) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }
    
    // التأكد من أن اسم المخزن غير مكرر
    if (storages.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        alert('هذا المخزن مسجل مسبقاً');
        return;
    }
    
    const newStorage = {
        id: Date.now(),
        name,
        location,
        manager,
        phone
    };
    
    storages.push(newStorage);
    saveData();
    
    // إعادة تعيين الحقول
    document.getElementById('storageName').value = '';
    document.getElementById('storageLocation').value = '';
    document.getElementById('storageManager').value = '';
    document.getElementById('storagePhone').value = '';
    
    // تحديث الواجهة
    loadStorages();
    populateStorageSelects();
    
    alert('تمت إضافة المخزن بنجاح!');
}

// حفظ البيانات في localStorage
function saveData() {
    localStorage.setItem('construction_products', JSON.stringify(products));
    localStorage.setItem('construction_additions', JSON.stringify(additions));
    localStorage.setItem('construction_withdrawals', JSON.stringify(withdrawals));
    localStorage.setItem('construction_users', JSON.stringify(users));
    localStorage.setItem('construction_storages', JSON.stringify(storages));
}

// البحث عن مادة
function searchProduct() {
    const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
    const resultsDiv = document.getElementById('searchResults');
    
    if (searchTerm.length < 1) {
        resultsDiv.innerHTML = '<p>اكتب اسم مادة في مربع البحث لعرض النتائج</p>';
        return;
    }
    
    const foundProducts = products.filter(product => 
        product.name.toLowerCase().includes(searchTerm)
    );
    
    if (foundProducts.length === 0) {
        resultsDiv.innerHTML = '<p class="alert alert-info">لا توجد نتائج للبحث. حاول بكلمات أخرى.</p>';
        return;
    }
    
    let resultsHTML = '<table><thead><tr><th>المادة</th><th>الوحدة</th><th>المخزون</th><th>الحالة</th></tr></thead><tbody>';
    
    foundProducts.forEach(product => {
        const additionsTotal = additions
            .filter(a => a.product === product.name)
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name)
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        
        let status = 'status-good';
        let statusText = 'جيد';
        
        if (remaining <= 0) {
            status = 'status-danger';
            statusText = 'نفذ';
        } else if (remaining <= product.minStock) {
            status = 'status-warning';
            statusText = 'منخفض';
        }
        
        resultsHTML += `
            <tr>
                <td>${product.name}</td>
                <td>${product.unit}</td>
                <td>${remaining}</td>
                <td class="${status}">${statusText}</td>
            </tr>
        `;
    });
    
    resultsHTML += '</tbody></table>';
    resultsDiv.innerHTML = resultsHTML;
}

// تأكيد الحذف
function confirmDelete(id, type) {
    itemToDelete = id;
    itemTypeToDelete = type;
    
    const modal = document.getElementById('deleteModal');
    const message = document.getElementById('deleteMessage');
    
    message.innerHTML = `هل أنت متأكد من أنك تريد الحذف؟<br><strong>هذا الإجراء لا يمكن التراجع عنه.</strong>`;
    
    modal.style.display = 'block';
}

// تأكيد حذف المستخدم
function confirmDeleteUser(username) {
    itemToDelete = username;
    itemTypeToDelete = 'user';
    
    const modal = document.getElementById('deleteModal');
    const message = document.getElementById('deleteMessage');
    
    message.innerHTML = `هل أنت متأكد من أنك تريد حذف المستخدم "${username}"؟<br><strong>هذا الإجراء لا يمكن التراجع عنه.</strong>`;
    
    modal.style.display = 'block';
}

// تأكيد حذف المخزن
function confirmDeleteStorage(id) {
    itemToDelete = id;
    itemTypeToDelete = 'storage';
    
    const modal = document.getElementById('deleteModal');
    const message = document.getElementById('deleteMessage');
    
    message.innerHTML = `هل أنت متأكد من أنك تريد حذف المخزن؟<br><strong>هذا الإجراء لا يمكن التراجع عنه.</strong>`;
    
    modal.style.display = 'block';
}

// تنفيذ الحذف
function deleteItem() {
    if (itemTypeToDelete === 'product') {
        // حذف مادة
        const productIndex = products.findIndex(p => p.id === itemToDelete);
        if (productIndex !== -1) {
            const productName = products[productIndex].name;
            
            // التحقق من وجود حركات لهذه المادة
            const hasAdditions = additions.some(a => a.product === productName);
            const hasWithdrawals = withdrawals.some(w => w.product === productName);
            
            if (hasAdditions || hasWithdrawals) {
                alert('لا يمكن حذف هذه المادة لأنها مرتبطة بحركات سابقة. يمكنك تعطيلها بدلاً من ذلك.');
                closeModal('deleteModal');
                return;
            }
            
            products.splice(productIndex, 1);
            alert('تم حذف المادة بنجاح!');
        }
    } else if (itemTypeToDelete === 'addition') {
        // حذف إضافة
        additions = additions.filter(a => a.id !== itemToDelete);
        alert('تم حذف سجل الإضافة بنجاح!');
    } else if (itemTypeToDelete === 'withdrawal') {
        // حذف صرف
        withdrawals = withdrawals.filter(w => w.id !== itemToDelete);
        alert('تم حذف سجل الصرف بنجاح!');
    } else if (itemTypeToDelete === 'user') {
        // حذف مستخدم
        users = users.filter(u => u.username !== itemToDelete);
        alert('تم حذف المستخدم بنجاح!');
    } else if (itemTypeToDelete === 'storage') {
        // حذف مخزن
        const storageIndex = storages.findIndex(s => s.id === itemToDelete);
        if (storageIndex !== -1) {
            const storageName = storages[storageIndex].name;
            
            // التحقق من وجود حركات لهذا المخزن
            const hasAdditions = additions.some(a => a.storage === storageName);
            const hasWithdrawals = withdrawals.some(w => w.storage === storageName);
            
            if (hasAdditions || hasWithdrawals) {
                alert('لا يمكن حذف هذا المخزن لأنه مرتبط بحركات سابقة.');
                closeModal('deleteModal');
                return;
            }
            
            storages.splice(storageIndex, 1);
            alert('تم حذف المخزن بنجاح!');
        }
    }
    
    saveData();
    closeModal('deleteModal');
    
    // تحديث الواجهة
    loadProducts();
    loadAdditions();
    loadWithdrawals();
    loadUsers();
    loadStorages();
    populateProductSelects();
    populateStorageSelects();
    updateStats();
    updateInventory();
    updateLastTransactions();
}

// تعديل مادة
function editProduct(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    const modal = document.getElementById('editModal');
    const title = document.getElementById('editModalTitle');
    const content = document.getElementById('editModalContent');
    
    title.textContent = `تعديل المادة: ${product.name}`;
    
    content.innerHTML = `
        <div class="form-group">
            <label for="editProductName">اسم المادة</label>
            <input type="text" id="editProductName" value="${product.name}" placeholder="اسم المادة">
        </div>
        <div class="form-group">
            <label for="editProductUnit">الوحدة</label>
            <select id="editProductUnit">
                <option value="كجم" ${product.unit === 'كجم' ? 'selected' : ''}>كجم</option>
                <option value="شيكارة" ${product.unit === 'شيكارة' ? 'selected' : ''}>شيكارة</option>
                <option value="طن" ${product.unit === 'طن' ? 'selected' : ''}>طن</option>
                <option value="متر" ${product.unit === 'متر' ? 'selected' : ''}>متر</option>
                <option value="متر مكعب" ${product.unit === 'متر مكعب' ? 'selected' : ''}>متر مكعب</option>
                <option value="لتر" ${product.unit === 'لتر' ? 'selected' : ''}>لتر</option>
                <option value="علبة" ${product.unit === 'علبة' ? 'selected' : ''}>علبة</option>
                <option value="كيس" ${product.unit === 'كيس' ? 'selected' : ''}>كيس</option>
                <option value="اقلام" ${product.unit === 'اقلام' ? 'selected' : ''}>اقلام</option>
                <option value="كتب" ${product.unit === 'كتب' ? 'selected' : ''}>كتب</option>
                <option value="وحده" ${product.unit === 'وحده' ? 'selected' : ''}>وحده</option>
                <option value="اخري" ${product.unit === 'اخري' ? 'selected' : ''}>اخري</option>
            </select>
        </div>
        <div class="form-group">
            <label for="editProductMinStock">حد إعادة الطلب</label>
            <input type="number" id="editProductMinStock" value="${product.minStock}" placeholder="الحد الأدنى للمخزون">
        </div>
        <div class="form-group">
            <label for="editProductCategory">الفئة</label>
            <select id="editProductCategory">
                <option value="مواد بناء" ${product.category === 'مواد بناء' ? 'selected' : ''}>مواد بناء</option>
                <option value="دهانات" ${product.category === 'دهانات' ? 'selected' : ''}>دهانات</option>
                <option value="أدوات" ${product.category === 'أدوات' ? 'selected' : ''}>أدوات</option>
                <option value="كهرباء" ${product.category === 'كهرباء' ? 'selected' : ''}>كهرباء</option>
                <option value="سباكة" ${product.category === 'سباكة' ? 'selected' : ''}>سباكة</option>
                <option value="مواد مكتبيه" ${product.category === 'مواد مكتبيه' ? 'selected' : ''}>مواد مكتبيه</option>
                <option value="مواد تالفه" ${product.category === 'مواد تالفه' ? 'selected' : ''}>مواد تالفه</option>
                <option value="أخرى" ${product.category === 'أخرى' ? 'selected' : ''}>أخرى</option>
            </select>
        </div>
        <div class="form-group">
            <label for="editProductNotes">ملاحظات</label>
            <input type="text" id="editProductNotes" value="${product.notes || ''}" placeholder="ملاحظات إضافية">
        </div>
        <button class="btn btn-success btn-full" onclick="saveProduct(${id})"><i class="fas fa-save"></i> حفظ التعديلات</button>
    `;
    
    modal.style.display = 'block';
}

// حفظ التعديلات على المادة
function saveProduct(id) {
    const name = document.getElementById('editProductName').value.trim();
    const unit = document.getElementById('editProductUnit').value;
    const minStock = parseInt(document.getElementById('editProductMinStock').value);
    const category = document.getElementById('editProductCategory').value;
    const notes = document.getElementById('editProductNotes').value.trim();
    
    if (!name || isNaN(minStock) || minStock < 0) {
        alert('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
        return;
    }
    
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
        // إذا تم تغيير الاسم، التحقق من عدم التكرار
        if (name !== products[index].name && products.some(p => p.name.toLowerCase() === name.toLowerCase())) {
            alert('هذا الاسم مسجل مسبقاً');
            return;
        }
        
        products[index] = { ...products[index], name, unit, minStock, category, notes };
        saveData();
        alert('تم تحديث المادة بنجاح!');
        closeModal('editModal');
        
        // تحديث الواجهة
        loadProducts();
        populateProductSelects();
        updateInventory();
    }
}

// تعديل إضافة
function editAddition(id) {
    const addition = additions.find(a => a.id === id);
    if (!addition) return;
    
    const modal = document.getElementById('editModal');
    const title = document.getElementById('editModalTitle');
    const content = document.getElementById('editModalContent');
    
    title.textContent = `تعديل الإضافة: ${addition.product}`;
    
    content.innerHTML = `
        <div class="form-group">
            <label for="editAddDate">التاريخ</label>
            <input type="date" id="editAddDate" value="${addition.date}">
        </div>
        <div class="form-group">
            <label for="editAddStorage">المخزن</label>
            <select id="editAddStorage">
                ${storages.map(s => `<option value="${s.name}" ${s.name === addition.storage ? 'selected' : ''}>${s.name}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label for="editAddProduct">المادة</label>
            <select id="editAddProduct">
                ${products.map(p => `<option value="${p.name}" ${p.name === addition.product ? 'selected' : ''}>${p.name}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label for="editAddQuantity">الكمية</label>
            <input type="number" id="editAddQuantity" value="${addition.quantity}" placeholder="الكمية المضافة">
        </div>
        <div class="form-group">
            <label for="editAddPrice">سعر الوحدة</label>
            <input type="number" id="editAddPrice" value="${addition.price}" placeholder="سعر الوحدة" step="0.01">
        </div>
        <div class="form-group">
            <label for="editAddSupplier">المورد</label>
            <input type="text" id="editAddSupplier" value="${addition.supplier}" placeholder="اسم المورد">
        </div>
        <div class="form-group">
            <label for="editAddDoc">رقم المستند</label>
            <input type="text" id="editAddDoc" value="${addition.doc}" placeholder="رقم المستند">
        </div>
        <button class="btn btn-success btn-full" onclick="saveAddition(${id})"><i class="fas fa-save"></i> حفظ التعديلات</button>
    `;
    
    modal.style.display = 'block';
}

// حفظ التعديلات على الإضافة
function saveAddition(id) {
    const date = document.getElementById('editAddDate').value;
    const storage = document.getElementById('editAddStorage').value;
    const product = document.getElementById('editAddProduct').value;
    const quantity = parseInt(document.getElementById('editAddQuantity').value);
    const price = parseFloat(document.getElementById('editAddPrice').value);
    const supplier = document.getElementById('editAddSupplier').value.trim();
    const doc = document.getElementById('editAddDoc').value.trim();
    
    if (!date || !storage || !product || isNaN(quantity) || quantity <= 0 || isNaN(price) || price < 0 || !supplier) {
        alert('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
        return;
    }
    
    const index = additions.findIndex(a => a.id === id);
    if (index !== -1) {
        additions[index] = { ...additions[index], date, storage, product, quantity, price, supplier, doc: doc || '-' };
        saveData();
        alert('تم تحديث الإضافة بنجاح!');
        closeModal('editModal');
        
        // تحديث الواجهة
        loadAdditions();
        updateStats();
        updateInventory();
        updateLastTransactions();
    }
}

// تعديل صرف
function editWithdrawal(id) {
    const withdrawal = withdrawals.find(w => w.id === id);
    if (!withdrawal) return;
    
    const modal = document.getElementById('editModal');
    const title = document.getElementById('editModalTitle');
    const content = document.getElementById('editModalContent');
    
    title.textContent = `تعديل الصرف: ${withdrawal.product}`;
    
    content.innerHTML = `
        <div class="form-group">
            <label for="editWithdrawDate">التاريخ</label>
            <input type="date" id="editWithdrawDate" value="${withdrawal.date}">
        </div>
        <div class="form-group">
            <label for="editWithdrawStorage">المخزن</label>
            <select id="editWithdrawStorage">
                ${storages.map(s => `<option value="${s.name}" ${s.name === withdrawal.storage ? 'selected' : ''}>${s.name}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label for="editWithdrawProduct">المادة</label>
            <select id="editWithdrawProduct">
                ${products.map(p => `<option value="${p.name}" ${p.name === withdrawal.product ? 'selected' : ''}>${p.name}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label for="editWithdrawQuantity">الكمية</label>
            <input type="number" id="editWithdrawQuantity" value="${withdrawal.quantity}" placeholder="الكمية المصروفة">
        </div>
        <div class="form-group">
            <label for="editWithdrawReceiver">المستلم/المشروع</label>
            <input type="text" id="editWithdrawReceiver" value="${withdrawal.receiver}" placeholder="اسم المستلم أو المشروع">
        </div>
        <div class="form-group">
            <label for="editWithdrawDoc">رقم المستند</label>
            <input type="text" id="editWithdrawDoc" value="${withdrawal.doc}" placeholder="رقم المستند">
        </div>
        <button class="btn btn-success btn-full" onclick="saveWithdrawal(${id})"><i class="fas fa-save"></i> حفظ التعديلات</button>
    `;
    
    modal.style.display = 'block';
}

// حفظ التعديلات على الصرف
function saveWithdrawal(id) {
    const date = document.getElementById('editWithdrawDate').value;
    const storage = document.getElementById('editWithdrawStorage').value;
    const product = document.getElementById('editWithdrawProduct').value;
    const quantity = parseInt(document.getElementById('editWithdrawQuantity').value);
    const receiver = document.getElementById('editWithdrawReceiver').value.trim();
    const doc = document.getElementById('editWithdrawDoc').value.trim();
    
    if (!date || !storage || !product || isNaN(quantity) || quantity <= 0 || !receiver) {
        alert('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
        return;
    }
    
    // التحقق من وجود كمية كافية في المخزون (باستثناء الكمية الحالية)
    const additionsTotal = additions
        .filter(a => a.product === product && a.storage === storage)
        .reduce((sum, a) => sum + a.quantity, 0);
    
    const currentWithdrawal = withdrawals.find(w => w.id === id);
    const otherWithdrawalsTotal = withdrawals
        .filter(w => w.product === product && w.storage === storage && w.id !== id)
        .reduce((sum, w) => sum + w.quantity, 0);
    
    const remaining = additionsTotal - otherWithdrawalsTotal;
    
    if (quantity > remaining) {
        alert(`الكمية المطلوبة (${quantity}) تتجاوز الكمية المتاحة (${remaining}) في المخزن المحدد`);
        return;
    }
    
    const index = withdrawals.findIndex(w => w.id === id);
    if (index !== -1) {
        withdrawals[index] = { ...withdrawals[index], date, storage, product, quantity, receiver, doc: doc || '-' };
        saveData();
        alert('تم تحديث الصرف بنجاح!');
        closeModal('editModal');
        
        // تحديث الواجهة
        loadWithdrawals();
        updateStats();
        updateInventory();
        updateLastTransactions();
    }
}

// تعديل مخزن
function editStorage(id) {
    const storage = storages.find(s => s.id === id);
    if (!storage) return;
    
    const modal = document.getElementById('editModal');
    const title = document.getElementById('editModalTitle');
    const content = document.getElementById('editModalContent');
    
    title.textContent = `تعديل المخزن: ${storage.name}`;
    
    content.innerHTML = `
        <div class="form-group">
            <label for="editStorageName">اسم المخزن</label>
            <input type="text" id="editStorageName" value="${storage.name}" placeholder="اسم المخزن">
        </div>
        <div class="form-group">
            <label for="editStorageLocation">الموقع</label>
            <input type="text" id="editStorageLocation" value="${storage.location}" placeholder="موقع المخزن">
        </div>
        <div class="form-group">
            <label for="editStorageManager">المسؤول</label>
            <input type="text" id="editStorageManager" value="${storage.manager}" placeholder="اسم مسؤول المخزن">
        </div>
        <div class="form-group">
            <label for="editStoragePhone">هاتف المخزن</label>
            <input type="text" id="editStoragePhone" value="${storage.phone}" placeholder="هاتف الاتصال">
        </div>
        <button class="btn btn-success btn-full" onclick="saveStorage(${id})"><i class="fas fa-save"></i> حفظ التعديلات</button>
    `;
    
    modal.style.display = 'block';
}

// حفظ التعديلات على المخزن
function saveStorage(id) {
    const name = document.getElementById('editStorageName').value.trim();
    const location = document.getElementById('editStorageLocation').value.trim();
    const manager = document.getElementById('editStorageManager').value.trim();
    const phone = document.getElementById('editStoragePhone').value.trim();
    
    if (!name || !location || !manager) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }
    
    const index = storages.findIndex(s => s.id === id);
    if (index !== -1) {
        // إذا تم تغيير الاسم، التحقق من عدم التكرار
        if (name !== storages[index].name && storages.some(s => s.name.toLowerCase() === name.toLowerCase())) {
            alert('هذا الاسم مسجل مسبقاً');
            return;
        }
        
        storages[index] = { ...storages[index], name, location, manager, phone };
        saveData();
        alert('تم تحديث المخزن بنجاح!');
        closeModal('editModal');
        
        // تحديث الواجهة
        loadStorages();
        populateStorageSelects();
    }
}

// تعديل صلاحيات المستخدم
function editUserPermission(username) {
    const user = users.find(u => u.username === username);
    if (!user) return;
    
    userToEdit = username;
    
    const modal = document.getElementById('permissionModal');
    const title = document.getElementById('permissionModalTitle');
    const permissionSelect = document.getElementById('userPermission');
    
    title.textContent = `تغيير صلاحيات المستخدم: ${username}`;
    permissionSelect.value = user.isAdmin ? 'admin' : 'user';
    
    modal.style.display = 'block';
}

// حفظ صلاحيات المستخدم
function saveUserPermission() {
    if (!userToEdit) return;
    
    const permission = document.getElementById('userPermission').value;
    const isAdmin = permission === 'admin';
    
    const index = users.findIndex(u => u.username === userToEdit);
    if (index !== -1) {
        users[index].isAdmin = isAdmin;
        saveData();
        alert('تم تحديث صلاحيات المستخدم بنجاح!');
        closeModal('permissionModal');
        
        // تحديث الواجهة
        loadUsers();
    }
}

// تعديل حركة (للجدول الرئيسي)
function editTransaction(id, type) {
    if (type === 'addition') {
        editAddition(id);
    } else {
        editWithdrawal(id);
    }
}

// إغلاق النموذج
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    userToEdit = null;
}

// طباعة تقرير المخزون
function printInventoryReport() {
    const selectedStorage = document.getElementById('inventoryStorage').value;
    const storageTitle = selectedStorage ? ` - ${selectedStorage}` : '';
    
    // إنشاء محتوى التقرير
    const printContent = createInventoryReportContent(selectedStorage);
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>تقرير المخزون</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .print-header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
                .print-title { font-size: 22px; font-weight: bold; margin-bottom: 5px; }
                .print-subtitle { font-size: 16px; margin-bottom: 10px; }
                .print-meta { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 14px; }
                .print-footer { text-align: center; margin-top: 30px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 12px; color: #666; }
                .print-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                .print-table th, .print-table td { padding: 8px; text-align: right; border: 1px solid #ddd; }
                .print-table th { background-color: #f5f5f5; font-weight: bold; }
                .print-summary { background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 15px 0; }
                .print-total { font-weight: bold; text-align: left; margin-top: 10px; padding-top: 10px; border-top: 1px solid #ddd; }
                .print-details { margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 5px; border-right: 4px solid #3498db; }
                .print-details h4 { margin-bottom: 10px; color: #2c3e50; }
                .print-details p { margin-bottom: 5px; }
                .print-status { display: inline-block; padding: 3px 10px; border-radius: 15px; font-size: 0.8rem; font-weight: bold; }
                .status-good-print { background-color: #d4edda; color: #155724; }
                .status-warning-print { background-color: #fff3cd; color: #856404; }
                .status-danger-print { background-color: #f8d7da; color: #721c24; }
            </style>
        </head>
        <body>${printContent}</body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// إنشاء محتوى تقرير المخزون للطباعة
function createInventoryReportContent(storage = '') {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    let storageInfo = storage ? `<p><strong>المخزن:</strong> ${storage}</p>` : '';
    
    let reportHTML = `
        <div class="print-header">
            <div class="print-title">تقرير المخزون</div>
            <div class="print-subtitle">نظام إدارة المخازن المعمارية</div>
            <div class="print-meta">
                <div><strong>تاريخ التقرير:</strong> ${currentDate}</div>
                <div><strong>المستخدم:</strong> ${currentUser.username}</div>
            </div>
            ${storageInfo}
        </div>
    `;
    
    // ملخص المخزون
    let totalProducts = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalValue = 0;
    
    let tableHTML = `
        <div class="print-details">
            <h4>تفاصيل المخزون</h4>
            <table class="print-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>اسم المادة</th>
                        <th>الوحدة</th>
                        <th>الإضافات</th>
                        <th>الصرف</th>
                        <th>المتبقي</th>
                        <th>حد الطلب</th>
                        <th>الحالة</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    products.forEach((product, index) => {
        const additionsTotal = additions
            .filter(a => a.product === product.name && (storage === '' || a.storage === storage))
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name && (storage === '' || w.storage === storage))
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        
        let status = 'جيد';
        let statusClass = 'status-good-print';
        
        if (remaining <= 0) {
            status = 'نفذ';
            statusClass = 'status-danger-print';
            outOfStockCount++;
        } else if (remaining <= product.minStock) {
            status = 'منخفض';
            statusClass = 'status-warning-print';
            lowStockCount++;
        }
        
        totalProducts++;
        
        // حساب القيمة التقريبية
        const productAdditions = additions.filter(a => a.product === product.name);
        const avgPrice = productAdditions.length > 0 ? 
            productAdditions.reduce((sum, a) => sum + a.price, 0) / productAdditions.length : 0;
        
        const productValue = remaining * avgPrice;
        totalValue += productValue;
        
        tableHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${product.name}</td>
                <td>${product.unit}</td>
                <td>${additionsTotal}</td>
                <td>${withdrawalsTotal}</td>
                <td>${remaining}</td>
                <td>${product.minStock}</td>
                <td><span class="print-status ${statusClass}">${status}</span></td>
            </tr>
        `;
    });
    
    tableHTML += `
                </tbody>
            </table>
        </div>
    `;
    
    reportHTML += tableHTML;
    
    // المواد المنخفضة
    let lowStockHTML = `
        <div class="print-details">
            <h4>المواد التي تحتاج إعادة طلب</h4>
    `;
    
    const lowStockProducts = products.filter(product => {
        const additionsTotal = additions
            .filter(a => a.product === product.name && (storage === '' || a.storage === storage))
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name && (storage === '' || w.storage === storage))
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        return remaining <= product.minStock;
    });
    
    if (lowStockProducts.length === 0) {
        lowStockHTML += '<p>لا توجد مواد منخفضة في المخزون</p>';
    } else {
        lowStockHTML += '<table class="print-table"><thead><tr><th>اسم المادة</th><th>المتبقي</th><th>حد الطلب</th><th>الحالة</th><th>الإجراء المطلوب</th></tr></thead><tbody>';
        
        lowStockProducts.forEach(product => {
            const additionsTotal = additions
                .filter(a => a.product === product.name && (storage === '' || a.storage === storage))
                .reduce((sum, a) => sum + a.quantity, 0);
            
            const withdrawalsTotal = withdrawals
                .filter(w => w.product === product.name && (storage === '' || w.storage === storage))
                .reduce((sum, w) => sum + w.quantity, 0);
            
            const remaining = additionsTotal - withdrawalsTotal;
            
            let status = 'منخفض';
            let action = 'يحتاج إعادة طلب';
            
            if (remaining <= 0) {
                status = 'نفذ';
                action = 'يحتاج توريد فوري';
            }
            
            lowStockHTML += `
                <tr>
                    <td>${product.name}</td>
                    <td>${remaining}</td>
                    <td>${product.minStock}</td>
                    <td><span class="print-status status-danger-print">${status}</span></td>
                    <td>${action}</td>
                </tr>
            `;
        });
        
        lowStockHTML += '</tbody></table>';
    }
    
    lowStockHTML += '</div>';
    reportHTML += lowStockHTML;
    
    // ملخص التقرير
    reportHTML += `
        <div class="print-summary">
            <h3>ملخص التقرير</h3>
            <p><strong>إجمالي عدد المواد:</strong> ${totalProducts}</p>
            <p><strong>المواد المنخفضة:</strong> ${lowStockCount}</p>
            <p><strong>المواد التي نفذت:</strong> ${outOfStockCount}</p>
            <p><strong>إجمالي القيمة التقديرية:</strong> ${totalValue.toFixed(2)} جنيه</p>
        </div>
    `;
    
    // تذييل التقرير
    reportHTML += `
        <div class="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة المخازن المعمارية</p>
            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()} - محمد رشاد | Hamo</p>
        </div>
    `;
    
    return reportHTML;
}

// تصدير البيانات
function exportData() {
    const data = {
        products,
        additions,
        withdrawals,
        users,
        storages
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "construction_data_" + new Date().toISOString().split('T')[0] + ".json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    
    alert('تم تصدير البيانات بنجاح!');
}

// تسجيل الدخول
function checkAutoLogin() {
    const remembered = localStorage.getItem('rememberedUser');
    if (remembered) {
        const userData = JSON.parse(remembered);
        const account = defaultAccounts.find(acc => 
            acc.username === userData.username && 
            acc.password === userData.password
        );
        
        if (account) {
            currentUser = {
                username: account.username,
                role: account.role,
                name: account.name,
                email: account.email,
                permissions: account.permissions
            };
            
            switchSection('home-section');
            document.getElementById('userName').textContent = currentUser.name;
            document.getElementById('userAvatar').textContent = currentUser.name.charAt(0);
            
            applyRoleRestrictions();
            updateDashboardStats();
            renderServicesTable();
            renderRequestsTable();
            renderUsersTable();
            renderReportsTable();
            
            addSystemLog('login', 'تم الدخول باستخدام خاصية تذكرني', currentUser.username);
            showAlert(`مرحباً بعودتك ${currentUser.name}!`, 'success');
        }
    }
}

function setupRealTimeValidation() {
    const inputs = document.querySelectorAll('.form-control[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateInput(this, this.type === 'password' ? 4 : 2);
        });
        
        input.addEventListener('input', function() {
            if (this.classList.contains('error')) {
                validateInput(this, this.type === 'password' ? 4 : 2);
            }
        });
    });
    
    const roleSelect = document.getElementById('role');
    if (roleSelect) {
        roleSelect.addEventListener('change', function() {
            if (!this.value) {
                this.classList.add('error');
            } else {
                this.classList.remove('error');
            }
        });
    }
}
 function login() {
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const storageUnit = document.getElementById('storageUnit').value;
            
             
                
            if (!username || !password || !storageUnit) {
                alert('يرجى ملء جميع الحقول المطلوبة');
                return;
            }
            
            
           
                
            const user = users.find(u => u.username === username && u.password === password);
            
            if (user) {
                currentUser = user;
                document.getElementById('loginPage').classList.add('hidden');
                document.getElementById('app').classList.remove('hidden');
                initSystem();
            }
            
            else {
                alert('اسم المستخدم أو كلمة المرور غير صحيحة');
            }
        }

// تسجيل الخروج
function logout() {
    currentUser = null;
    document.getElementById('app').classList.add('hidden');
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// عرض نموذج التسجيل
function showRegisterForm() {
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('registerPage').classList.remove('hidden');
    
    // إظهار خيار منح صلاحيات المدير فقط للمديرين
    if (currentUser && currentUser.isAdmin) {
        document.getElementById('adminCheckboxContainer').style.display = 'block';
    }
}

// عرض نموذج تسجيل الدخول
function showLoginForm() {
    document.getElementById('registerPage').classList.add('hidden');
    document.getElementById('loginPage').classList.remove('hidden');
}

// تسجيل مستخدم جديد
function register() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const storageUnit = document.getElementById('newStorageUnit').value;
    const isAdmin = document.getElementById('isAdmin') ? document.getElementById('isAdmin').checked : false;
    
    if (!username || !password || !confirmPassword || !storageUnit) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('كلمة المرور غير متطابقة');
        return;
    }
    
    if (users.some(u => u.username === username)) {
        alert('اسم المستخدم موجود مسبقاً');
        return;
    }
    
    const newUser = {
        username,
        password,
        storageUnit,
        isAdmin,
        registrationDate: new Date().toLocaleDateString('ar-EG')
    };
    
    users.push(newUser);
    saveData();
    
    alert('تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول');
    showLoginForm();
}

// إغلاق النماذج عند النقر خارجها
window.onclick = function(event) {
    const modals = document.getElementsByClassName('modal');
    for (let i = 0; i < modals.length; i++) {
        if (event.target == modals[i]) {
            modals[i].style.display = 'none';
            userToEdit = null;
        }
    }
};

// تبويب التنقل بين الصفحات
function openTab(tabName) {
    const tabs = document.getElementsByClassName('tab-content');
    for (let i = 0; i < tabs.length; i++) {
        tabs[i].classList.remove('active');
    }
    
    const tabButtons = document.getElementsByClassName('tab');
    for (let i = 0; i < tabButtons.length; i++) {
        tabButtons[i].classList.remove('active');
    }
    
    document.getElementById(tabName).classList.add('active');
    event.currentTarget.classList.add('active');
    
    // إذا كان المستخدم ليس مديراً، إخفاء الصفحات الخاصة بالمدير
    if ((tabName === 'users' || tabName === 'storage') && (!currentUser || !currentUser.isAdmin)) {
        alert('هذه الصفحة متاحة فقط للمديرين');
        document.getElementById(tabName).classList.remove('active');
        document.getElementById('main').classList.add('active');
        
        const tab = document.querySelector(`.tab[onclick="openTab('${tabName}')"]`);
        if (tab) tab.classList.remove('active');
        
        document.querySelector('.tab[onclick="openTab(\'main\')"]').classList.add('active');
    }
}

// دوال التقارير الجديدة

// إنشاء تقرير حسب النوع
function generateReport(type) {
    const storage = document.getElementById('reportStorage').value;
    const dateFrom = document.getElementById('reportDateFrom').value;
    const dateTo = document.getElementById('reportDateTo').value;
    
    let reportHTML = '';
    
    switch(type) {
        case 'inventory':
            reportHTML = generateInventoryReport(storage);
            break;
        case 'movements':
            reportHTML = generateMovementsReport(storage, dateFrom, dateTo);
            break;
        case 'lowstock':
            reportHTML = generateLowStockReport(storage);
            break;
        case 'additions':
            reportHTML = generateAdditionsReport(storage, dateFrom, dateTo);
            break;
        case 'withdrawals':
            reportHTML = generateWithdrawalsReport(storage, dateFrom, dateTo);
            break;
        case 'financial':
            reportHTML = generateFinancialReport(storage);
            break;
        default:
            reportHTML = '<p>اختر نوع التقرير</p>';
    }
    
    document.getElementById('reportPreview').innerHTML = reportHTML;
}

// إنشاء تقرير مخصص
function generateCustomReport() {
    const format = document.getElementById('reportFormat').value;
    generateReport('inventory'); // يمكن تعديل هذا ليكون أكثر مرونة
    
    if (format === 'pdf' || format === 'excel') {
        alert(`سيتم تصدير التقرير بتنسيق ${format.toUpperCase()} (هذه ميزة محاكاة)`);
    }
}

// إنشاء تقرير المخزون
function generateInventoryReport(storage = '') {
    return createInventoryReportContent(storage);
}

// إنشاء تقرير الحركات
function generateMovementsReport(storage = '', dateFrom = '', dateTo = '') {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    let storageInfo = storage ? `<p><strong>المخزن:</strong> ${storage}</p>` : '';
    let dateRangeInfo = '';
    
    if (dateFrom && dateTo) {
        dateRangeInfo = `<p><strong>الفترة:</strong> من ${dateFrom} إلى ${dateTo}</p>`;
    } else if (dateFrom) {
        dateRangeInfo = `<p><strong>من تاريخ:</strong> ${dateFrom}</p>`;
    } else if (dateTo) {
        dateRangeInfo = `<p><strong>إلى تاريخ:</strong> ${dateTo}</p>`;
    }
    
    let reportHTML = `
        <div class="print-header">
            <div class="print-title">تقرير الحركات</div>
            <div class="print-subtitle">نظام إدارة المخازن المعمارية</div>
            <div class="print-meta">
                <div><strong>تاريخ التقرير:</strong> ${currentDate}</div>
                <div><strong>المستخدم:</strong> ${currentUser.username}</div>
            </div>
            ${storageInfo}
            ${dateRangeInfo}
        </div>
    `;
    
    // جمع جميع الحركات
    const allMovements = [
        ...additions.map(a => ({ ...a, type: 'إضافة', details: a.supplier })),
        ...withdrawals.map(w => ({ ...w, type: 'صرف', details: w.receiver }))
    ];
    
    // تصفية حسب المخزن والتاريخ
    let filteredMovements = allMovements;
    
    if (storage) {
        filteredMovements = filteredMovements.filter(m => m.storage === storage);
    }
    
    if (dateFrom) {
        filteredMovements = filteredMovements.filter(m => m.date >= dateFrom);
    }
    
    if (dateTo) {
        filteredMovements = filteredMovements.filter(m => m.date <= dateTo);
    }
    
    // ترتيب الحركات
    filteredMovements.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let tableHTML = `
        <div class="print-details">
            <h4>تفاصيل الحركات</h4>
    `;
    
    if (filteredMovements.length === 0) {
        tableHTML += '<p>لا توجد حركات في الفترة المحددة</p>';
    } else {
        tableHTML += `
            <table class="print-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>التاريخ</th>
                        <th>نوع الحركة</th>
                        <th>المادة</th>
                        <th>الكمية</th>
                        <th>المخزن</th>
                        <th>التفاصيل</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        filteredMovements.forEach((movement, index) => {
            tableHTML += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${movement.date}</td>
                    <td>${movement.type}</td>
                    <td>${movement.product}</td>
                    <td>${movement.quantity}</td>
                    <td>${movement.storage}</td>
                    <td>${movement.details}</td>
                </tr>
            `;
        });
        
        tableHTML += '</tbody></table>';
    }
    
    tableHTML += '</div>';
    reportHTML += tableHTML;
    
    // ملخص التقرير
    reportHTML += `
        <div class="print-summary">
            <h3>ملخص التقرير</h3>
            <p><strong>إجمالي عدد الحركات:</strong> ${filteredMovements.length}</p>
            <p><strong>عدد الإضافات:</strong> ${filteredMovements.filter(m => m.type === 'إضافة').length}</p>
            <p><strong>عدد عمليات الصرف:</strong> ${filteredMovements.filter(m => m.type === 'صرف').length}</p>
        </div>
    `;
    
    // تذييل التقرير
    reportHTML += `
        <div class="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة المخازن المعمارية</p>
            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()} - محمد رشاد | Hamo</p>
        </div>
    `;
    
    return reportHTML;
}

// إنشاء تقرير المواد المنخفضة
function generateLowStockReport(storage = '') {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    let storageInfo = storage ? `<p><strong>المخزن:</strong> ${storage}</p>` : '';
    
    let reportHTML = `
        <div class="print-header">
            <div class="print-title">تقرير المواد المنخفضة</div>
            <div class="print-subtitle">نظام إدارة المخازن المعمارية</div>
            <div class="print-meta">
                <div><strong>تاريخ التقرير:</strong> ${currentDate}</div>
                <div><strong>المستخدم:</strong> ${currentUser.username}</div>
            </div>
            ${storageInfo}
        </div>
    `;
    
    let tableHTML = `
        <div class="print-details">
            <h4>المواد المنخفضة</h4>
    `;
    
    const lowStockProducts = products.filter(product => {
        const additionsTotal = additions
            .filter(a => a.product === product.name && (storage === '' || a.storage === storage))
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name && (storage === '' || w.storage === storage))
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        return remaining <= product.minStock;
    });
    
    if (lowStockProducts.length === 0) {
        tableHTML += '<p>لا توجد مواد منخفضة في المخزون</p>';
    } else {
        tableHTML += `
            <table class="print-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>اسم المادة</th>
                        <th>الوحدة</th>
                        <th>المخزون الحالي</th>
                        <th>حد الطلب</th>
                        <th>الحالة</th>
                        <th>الإجراء المطلوب</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        lowStockProducts.forEach((product, index) => {
            const additionsTotal = additions
                .filter(a => a.product === product.name && (storage === '' || a.storage === storage))
                .reduce((sum, a) => sum + a.quantity, 0);
            
            const withdrawalsTotal = withdrawals
                .filter(w => w.product === product.name && (storage === '' || w.storage === storage))
                .reduce((sum, w) => sum + w.quantity, 0);
            
            const remaining = additionsTotal - withdrawalsTotal;
            
            let status = 'منخفض';
            let action = 'يحتاج إعادة طلب';
            
            if (remaining <= 0) {
                status = 'نفذ';
                action = 'يحتاج توريد فوري';
            }
            
            tableHTML += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${product.name}</td>
                    <td>${product.unit}</td>
                    <td>${remaining}</td>
                    <td>${product.minStock}</td>
                    <td><span class="print-status status-danger-print">${status}</span></td>
                    <td>${action}</td>
                </tr>
            `;
        });
        
        tableHTML += '</tbody></table>';
    }
    
    tableHTML += '</div>';
    reportHTML += tableHTML;
    
    // ملخص التقرير
    reportHTML += `
        <div class="print-summary">
            <h3>ملخص التقرير</h3>
            <p><strong>إجمالي عدد المواد المنخفضة:</strong> ${lowStockProducts.length}</p>
            <p><strong>المواد التي نفذت تماماً:</strong> ${lowStockProducts.filter(p => {
                const additionsTotal = additions
                    .filter(a => a.product === p.name && (storage === '' || a.storage === storage))
                    .reduce((sum, a) => sum + a.quantity, 0);
                
                const withdrawalsTotal = withdrawals
                    .filter(w => w.product === p.name && (storage === '' || w.storage === storage))
                    .reduce((sum, w) => sum + w.quantity, 0);
                
                const remaining = additionsTotal - withdrawalsTotal;
                return remaining <= 0;
            }).length}</strong></p>
        </div>
    `;
    
    // تذييل التقرير
    reportHTML += `
        <div class="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة المخازن المعمارية</p>
            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()} - محمد رشاد | Hamo</p>
        </div>
    `;
    
    return reportHTML;
}

// إنشاء تقرير الإضافات
function generateAdditionsReport(storage = '', dateFrom = '', dateTo = '') {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    let storageInfo = storage ? `<p><strong>المخزن:</strong> ${storage}</p>` : '';
    let dateRangeInfo = '';
    
    if (dateFrom && dateTo) {
        dateRangeInfo = `<p><strong>الفترة:</strong> من ${dateFrom} إلى ${dateTo}</p>`;
    } else if (dateFrom) {
        dateRangeInfo = `<p><strong>من تاريخ:</strong> ${dateFrom}</p>`;
    } else if (dateTo) {
        dateRangeInfo = `<p><strong>إلى تاريخ:</strong> ${dateTo}</p>`;
    }
    
    let reportHTML = `
        <div class="print-header">
            <div class="print-title">تقرير الإضافات</div>
            <div class="print-subtitle">نظام إدارة المخازن المعمارية</div>
            <div class="print-meta">
                <div><strong>تاريخ التقرير:</strong> ${currentDate}</div>
                <div><strong>المستخدم:</strong> ${currentUser.username}</div>
            </div>
            ${storageInfo}
            ${dateRangeInfo}
        </div>
    `;
    
    // تصفية الإضافات
    let filteredAdditions = additions;
    
    if (storage) {
        filteredAdditions = filteredAdditions.filter(a => a.storage === storage);
    }
    
    if (dateFrom) {
        filteredAdditions = filteredAdditions.filter(a => a.date >= dateFrom);
    }
    
    if (dateTo) {
        filteredAdditions = filteredAdditions.filter(a => a.date <= dateTo);
    }
    
    // ترتيب الإضافات
    filteredAdditions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let tableHTML = `
        <div class="print-details">
            <h4>تفاصيل الإضافات</h4>
    `;
    
    if (filteredAdditions.length === 0) {
        tableHTML += '<p>لا توجد إضافات في الفترة المحددة</p>';
    } else {
        tableHTML += `
            <table class="print-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>التاريخ</th>
                        <th>المادة</th>
                        <th>الكمية</th>
                        <th>السعر</th>
                        <th>القيمة</th>
                        <th>المورد</th>
                        <th>المخزن</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        let totalValue = 0;
        
        filteredAdditions.forEach((addition, index) => {
            const value = addition.quantity * addition.price;
            totalValue += value;
            
            tableHTML += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${addition.date}</td>
                    <td>${addition.product}</td>
                    <td>${addition.quantity}</td>
                    <td>${addition.price}</td>
                    <td>${value}</td>
                    <td>${addition.supplier}</td>
                    <td>${addition.storage}</td>
                </tr>
            `;
        });
        
        tableHTML += `
                <tr class="print-total">
                    <td colspan="5"><strong>الإجمالي</strong></td>
                    <td colspan="3"><strong>${totalValue.toFixed(2)} جنيه</strong></td>
                </tr>
            </tbody>
        </table>
        `;
    }
    
    tableHTML += '</div>';
    reportHTML += tableHTML;
    
    // ملخص التقرير
    reportHTML += `
        <div class="print-summary">
            <h3>ملخص التقرير</h3>
            <p><strong>إجمالي عدد الإضافات:</strong> ${filteredAdditions.length}</p>
            <p><strong>إجمالي القيمة:</strong> ${filteredAdditions.reduce((sum, a) => sum + (a.quantity * a.price), 0).toFixed(2)} جنيه</p>
        </div>
    `;
    
    // تذييل التقرير
    reportHTML += `
        <div class="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة المخازن المعمارية</p>
            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()} - محمد رشاد | Hamo</p>
        </div>
    `;
    
    return reportHTML;
}

// إنشاء تقرير الصرف
function generateWithdrawalsReport(storage = '', dateFrom = '', dateTo = '') {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    let storageInfo = storage ? `<p><strong>المخزن:</strong> ${storage}</p>` : '';
    let dateRangeInfo = '';
    
    if (dateFrom && dateTo) {
        dateRangeInfo = `<p><strong>الفترة:</strong> من ${dateFrom} إلى ${dateTo}</p>`;
    } else if (dateFrom) {
        dateRangeInfo = `<p><strong>من تاريخ:</strong> ${dateFrom}</p>`;
    } else if (dateTo) {
        dateRangeInfo = `<p><strong>إلى تاريخ:</strong> ${dateTo}</p>`;
    }
    
    let reportHTML = `
        <div class="print-header">
            <div class="print-title">تقرير الصرف</div>
            <div class="print-subtitle">نظام إدارة المخازن المعمارية</div>
            <div class="print-meta">
                <div><strong>تاريخ التقرير:</strong> ${currentDate}</div>
                <div><strong>المستخدم:</strong> ${currentUser.username}</div>
            </div>
            ${storageInfo}
            ${dateRangeInfo}
        </div>
    `;
    
    // تصفية الصرف
    let filteredWithdrawals = withdrawals;
    
    if (storage) {
        filteredWithdrawals = filteredWithdrawals.filter(w => w.storage === storage);
    }
    
    if (dateFrom) {
        filteredWithdrawals = filteredWithdrawals.filter(w => w.date >= dateFrom);
    }
    
    if (dateTo) {
        filteredWithdrawals = filteredWithdrawals.filter(w => w.date <= dateTo);
    }
    
    // ترتيب الصرف
    filteredWithdrawals.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let tableHTML = `
        <div class="print-details">
            <h4>تفاصيل الصرف</h4>
    `;
    
    if (filteredWithdrawals.length === 0) {
        tableHTML += '<p>لا توجد عمليات صرف في الفترة المحددة</p>';
    } else {
        tableHTML += `
            <table class="print-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>التاريخ</th>
                        <th>المادة</th>
                        <th>الكمية</th>
                        <th>المستلم</th>
                        <th>رقم المستند</th>
                        <th>المخزن</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        let totalQuantity = 0;
        
        filteredWithdrawals.forEach((withdrawal, index) => {
            totalQuantity += withdrawal.quantity;
            
            tableHTML += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${withdrawal.date}</td>
                    <td>${withdrawal.product}</td>
                    <td>${withdrawal.quantity}</td>
                    <td>${withdrawal.receiver}</td>
                    <td>${withdrawal.doc || '-'}</td>
                    <td>${withdrawal.storage}</td>
                </tr>
            `;
        });
        
        tableHTML += `
                <tr class="print-total">
                    <td colspan="3"><strong>الإجمالي</strong></td>
                    <td colspan="4"><strong>${totalQuantity}</strong></td>
                </tr>
            </tbody>
        </table>
        `;
    }
    
    tableHTML += '</div>';
    reportHTML += tableHTML;
    
    // ملخص التقرير
    reportHTML += `
        <div class="print-summary">
            <h3>ملخص التقرير</h3>
            <p><strong>إجمالي عدد عمليات الصرف:</strong> ${filteredWithdrawals.length}</p>
            <p><strong>إجمالي الكمية المصروفة:</strong> ${filteredWithdrawals.reduce((sum, w) => sum + w.quantity, 0)}</p>
        </div>
    `;
    
    // تذييل التقرير
    reportHTML += `
        <div class="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة المخازن المعمارية</p>
            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()} - محمد رشاد | Hamo</p>
        </div>
    `;
    
    return reportHTML;
}

// إنشاء تقرير مالي
function generateFinancialReport(storage = '') {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    let storageInfo = storage ? `<p><strong>المخزن:</strong> ${storage}</p>` : '';
    
    let reportHTML = `
        <div class="print-header">
            <div class="print-title">تقرير مالي</div>
            <div class="print-subtitle">نظام إدارة المخازن المعمارية</div>
            <div class="print-meta">
                <div><strong>تاريخ التقرير:</strong> ${currentDate}</div>
                <div><strong>المستخدم:</strong> ${currentUser.username}</div>
            </div>
            ${storageInfo}
        </div>
    `;
    
    let tableHTML = `
        <div class="print-details">
            <h4>القيمة المالية للمخزون</h4>
            <table class="print-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>اسم المادة</th>
                        <th>الوحدة</th>
                        <th>المخزون الحالي</th>
                        <th>متوسط سعر الشراء</th>
                        <th>القيمة الإجمالية</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    let totalValue = 0;
    
    products.forEach((product, index) => {
        const additionsTotal = additions
            .filter(a => a.product === product.name && (storage === '' || a.storage === storage))
            .reduce((sum, a) => sum + a.quantity, 0);
        
        const withdrawalsTotal = withdrawals
            .filter(w => w.product === product.name && (storage === '' || w.storage === storage))
            .reduce((sum, w) => sum + w.quantity, 0);
        
        const remaining = additionsTotal - withdrawalsTotal;
        
        // حساب متوسط سعر الشراء
        const productAdditions = additions.filter(a => a.product === product.name && (storage === '' || a.storage === storage));
        const avgPrice = productAdditions.length > 0 ? 
            productAdditions.reduce((sum, a) => sum + a.price, 0) / productAdditions.length : 0;
        
        const productValue = remaining * avgPrice;
        totalValue += productValue;
        
        tableHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${product.name}</td>
                <td>${product.unit}</td>
                <td>${remaining}</td>
                <td>${avgPrice.toFixed(2)}</td>
                <td>${productValue.toFixed(2)}</td>
            </tr>
        `;
    });
    
    tableHTML += `
            <tr class="print-total">
                <td colspan="5"><strong>إجمالي قيمة المخزون</strong></td>
                <td><strong>${totalValue.toFixed(2)} جنيه</strong></td>
            </tr>
        </tbody>
    </table>
    </div>
    `;
    
    reportHTML += tableHTML;
    
    // ملخص التقرير
    reportHTML += `
        <div class="print-summary">
            <h3>ملخص التقرير</h3>
            <p><strong>إجمالي عدد المواد:</strong> ${products.length}</p>
            <p><strong>إجمالي قيمة المخزون:</strong> ${totalValue.toFixed(2)} جنيه</p>
        </div>
    `;
    
    // تذييل التقرير
    reportHTML += `
        <div class="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة المخازن المعمارية</p>
            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()} - محمد رشاد | Hamo</p>
        </div>
    `;
    
    return reportHTML;
}

// طباعة التقرير من المعاينة
function printReportFromPreview() {
    const reportContent = document.getElementById('reportPreview').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>تقرير المخازن</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .print-header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
                .print-title { font-size: 22px; font-weight: bold; margin-bottom: 5px; }
                .print-subtitle { font-size: 16px; margin-bottom: 10px; }
                .print-meta { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 14px; }
                .print-footer { text-align: center; margin-top: 30px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 12px; color: #666; }
                .print-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                .print-table th, .print-table td { padding: 8px; text-align: right; border: 1px solid #ddd; }
                .print-table th { background-color: #f5f5f5; font-weight: bold; }
                .print-summary { background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 15px 0; }
                .print-total { font-weight: bold; text-align: left; margin-top: 10px; padding-top: 10px; border-top: 1px solid #ddd; }
                .print-details { margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 5px; border-right: 4px solid #3498db; }
                .print-details h4 { margin-bottom: 10px; color: #2c3e50; }
                .print-details p { margin-bottom: 5px; }
                .print-status { display: inline-block; padding: 3px 10px; border-radius: 15px; font-size: 0.8rem; font-weight: bold; }
                .status-good-print { background-color: #d4edda; color: #155724; }
                .status-warning-print { background-color: #fff3cd; color: #856404; }
                .status-danger-print { background-color: #f8d7da; color: #721c24; }
            </style>
        </head>
        <body>${reportContent}</body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// تصدير التقرير
function exportReport() {
    const reportContent = document.getElementById('reportPreview').innerHTML;
    const dataStr = "data:text/html;charset=utf-8," + encodeURIComponent(`
        <html dir="rtl">
        <head>
            <title>تقرير المخازن</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .print-header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
                .print-title { font-size: 22px; font-weight: bold; margin-bottom: 5px; }
                .print-subtitle { font-size: 16px; margin-bottom: 10px; }
                .print-meta { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 14px; }
                .print-footer { text-align: center; margin-top: 30px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 12px; color: #666; }
                .print-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                .print-table th, .print-table td { padding: 8px; text-align: right; border: 1px solid #ddd; }
                .print-table th { background-color: #f5f5f5; font-weight: bold; }
                .print-summary { background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 15px 0; }
                .print-total { font-weight: bold; text-align: left; margin-top: 10px; padding-top: 10px; border-top: 1px solid #ddd; }
                .print-details { margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 5px; border-right: 4px solid #3498db; }
                .print-details h4 { margin-bottom: 10px; color: #2c3e50; }
                .print-details p { margin-bottom: 5px; }
                .print-status { display: inline-block; padding: 3px 10px; border-radius: 15px; font-size: 0.8rem; font-weight: bold; }
                .status-good-print { background-color: #d4edda; color: #155724; }
                .status-warning-print { background-color: #fff3cd; color: #856404; }
                .status-danger-print { background-color: #f8d7da; color: #721c24; }
            </style>
        </head>
        <body>${reportContent}</body>
        </html>
    `);
    
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "construction_report_" + new Date().toISOString().split('T')[0] + ".html");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    
    alert('تم تصدير التقرير بنجاح!');
}

// تهيئة النظام عند التحميل
window.onload = function() {
    // ملء قوائم المخازن في صفحة التسجيل
    const storageUnitSelect = document.getElementById('storageUnit');
    const newStorageUnitSelect = document.getElementById('newStorageUnit');
    
    storages.forEach(storage => {
        const option = document.createElement('option');
        option.value = storage.name;
        option.textContent = storage.name;
        
        storageUnitSelect.appendChild(option.cloneNode(true));
        newStorageUnitSelect.appendChild(option.cloneNode(true));
    });
};