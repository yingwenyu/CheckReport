// 全局變量
let inspectionItems = [];
let currentStep = 1;
let draftSaved = false;

// 頁面加載完成後初始化
document.addEventListener('DOMContentLoaded', function() {
    // 設置日期選擇器的最大值為今天（不可選未來日期）
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('inspection-date-start').max = today;
    document.getElementById('inspection-date-end').max = today;
    document.getElementById('statement-date').max = today;
    
    // 初始化「其他」選項的條件顯示
    document.getElementById('other-source-radio').addEventListener('change', function() {
        document.getElementById('other-source-input').style.display = this.checked ? 'block' : 'none';
    });
    
    // 初始化多選下拉選單
    initMultiSelect('inspectors', 'selected-inspectors');
    initMultiSelect('inspection-category', 'selected-categories');
    
    // 初始化字數計數器
    initCharCounter('inspection-method', 'method-char-count', 300);
    initCharCounter('inspection-item', 'item-char-count', 300);
    initCharCounter('deficiency-opinion', 'opinion-char-count', 500);
    
    // 初始化圖片上傳
    document.getElementById('evidence-upload').addEventListener('change', handleImageUpload);
});

// 步驟導航功能
function goToStep(step) {
    // 只能前往已完成的步驟或下一步
    if (step > currentStep + 1 || step < 1 || step > 4) return;
    
    // 隱藏所有步驟頁面
    document.querySelectorAll('.step-page').forEach(page => {
        page.classList.remove('active');
    });
    
    // 顯示目標步驟頁面
    document.getElementById(`step-${step}`).classList.add('active');
    
    // 更新步驟狀態
    document.querySelectorAll('.step').forEach((stepEl, index) => {
        const stepNum = index + 1;
        stepEl.classList.remove('active', 'completed');
        
        if (stepNum < step) {
            stepEl.classList.add('completed');
        } else if (stepNum === step) {
            stepEl.classList.add('active');
        }
    });
    
    // 更新麵包屑
    const stepTitles = ['基本資料', '查核資料', '總表', '意見結果'];
    document.getElementById('current-step-title').textContent = stepTitles[step - 1];
    
    // 更新當前步驟
    currentStep = step;
    
    // 如果進入步驟3，更新總表
    if (step === 3) {
        updateSummaryTable();
    }
    
    // 滾動到頁面頂部
    window.scrollTo(0, 0);
}

// 驗證並前往下一步
function validateAndGoToStep(nextStep) {
    if (nextStep === 2) {
        // 驗證基本資料表單
        const form = document.getElementById('basic-info-form');
        const isValid = validateBasicInfoForm();
        
        if (isValid) {
            goToStep(nextStep);
        }
    } else if (nextStep === 3) {
        // 驗證是否至少有一個查核項目
        if (inspectionItems.length === 0) {
            alert('請至少新增一個查核項目');
            return;
        }
        
        goToStep(nextStep);
    } else {
        goToStep(nextStep);
    }
}

// 驗證基本資料表單
function validateBasicInfoForm() {
    // 移除所有錯誤訊息
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.form-group').forEach(el => el.classList.remove('error'));
    
    let isValid = true;
    
    // 檢查案件來源
    const caseSourceRadios = document.querySelectorAll('input[name="case-source"]');
    let caseSourceSelected = false;
    caseSourceRadios.forEach(radio => {
        if (radio.checked) caseSourceSelected = true;
    });
    
    if (!caseSourceSelected) {
        showError(caseSourceRadios[0].closest('.form-group'), '請選擇案件來源');
        isValid = false;
    }
    
    // 檢查「其他」選項是否有填寫說明
    const otherSourceRadio = document.getElementById('other-source-radio');
    const otherSourceInput = document.querySelector('#other-source-input input');
    
    if (otherSourceRadio.checked && otherSourceInput.value.trim() === '') {
        showError(otherSourceInput.closest('.form-group'), '請說明其他來源');
        isValid = false;
    }
    
    // 檢查查核時間起迄
    const startDate = document.getElementById('inspection-date-start');
    const endDate = document.getElementById('inspection-date-end');
    
    if (startDate.value === '') {
        showError(startDate.closest('.form-group'), '請選擇查核開始日期');
        isValid = false;
    }
    
    if (endDate.value === '') {
        showError(endDate.closest('.form-group'), '請選擇查核結束日期');
        isValid = false;
    }
    
    if (startDate.value !== '' && endDate.value !== '' && startDate.value > endDate.value) {
        showError(endDate.closest('.form-group'), '結束日期不可早於開始日期');
        isValid = false;
    }
    
    // 檢查檢測機構名稱
    const institutionName = document.getElementById('institution-name');
    if (institutionName.value === '') {
        showError(institutionName.closest('.form-group'), '請選擇檢測機構');
        isValid = false;
    }
    
    // 檢查查核人員
    const selectedInspectors = document.querySelectorAll('#selected-inspectors .selected-item');
    if (selectedInspectors.length === 0) {
        showError(document.getElementById('inspectors').closest('.form-group'), '請至少選擇一位查核人員');
        isValid = false;
    }
    
    // 檢查檢驗室許可類別
    const labTypeCheckboxes = document.querySelectorAll('input[name="lab-type"]');
    let labTypeSelected = false;
    labTypeCheckboxes.forEach(checkbox => {
        if (checkbox.checked) labTypeSelected = true;
    });
    
    if (!labTypeSelected) {
        showError(labTypeCheckboxes[0].closest('.form-group'), '請至少選擇一個檢驗室許可類別');
        isValid = false;
    }
    
    return isValid;
}

// 顯示錯誤訊息
function showError(formGroup, message) {
    formGroup.classList.add('error');
    const errorMessage = document.createElement('div');
    errorMessage.className = 'error-message';
    errorMessage.textContent = message;
    formGroup.appendChild(errorMessage);
}

// 初始化多選下拉選單
function initMultiSelect(selectId, selectedContainerId) {
    const select = document.getElementById(selectId);
    const selectedContainer = document.getElementById(selectedContainerId);
    
    select.addEventListener('change', function() {
        selectedContainer.innerHTML = '';
        
        Array.from(this.selectedOptions).forEach(option => {
            const item = document.createElement('div');
            item.className = 'selected-item';
            item.dataset.value = option.value;
            item.innerHTML = `
                ${option.text}
                <span class="remove" onclick="removeSelectedItem('${selectId}', '${option.value}', this)">&times;</span>
            `;
            selectedContainer.appendChild(item);
        });
    });
}

// 移除已選項目
function removeSelectedItem(selectId, value, element) {
    const select = document.getElementById(selectId);
    const option = Array.from(select.options).find(opt => opt.value === value);
    
    if (option) {
        option.selected = false;
    }
    
    element.parentElement.remove();
}

// 初始化字數計數器
function initCharCounter(textareaId, counterId, maxLength) {
    const textarea = document.getElementById(textareaId);
    const counter = document.getElementById(counterId);
    
    textarea.addEventListener('input', function() {
        const count = this.value.length;
        counter.textContent = count;
        
        if (count > maxLength) {
            counter.style.color = 'var(--error-color)';
        } else {
            counter.style.color = '';
        }
    });
}

// 處理圖片上傳
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // 檢查檔案類型
    if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
        alert('請上傳 JPEG 或 PNG 格式的圖片');
        event.target.value = '';
        return;
    }
    
    // 檢查檔案大小（5MB = 5 * 1024 * 1024 bytes）
    if (file.size > 5 * 1024 * 1024) {
        alert('圖片大小不可超過 5MB');
        event.target.value = '';
        return;
    }
    
    // 顯示預覽
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('image-preview');
        const previewImage = document.getElementById('preview-image');
        
        previewImage.src = e.target.result;
        preview.style.display = 'block';
    };
    
    reader.readAsDataURL(file);
}

// 移除已上傳圖片
function removeImage() {
    const preview = document.getElementById('image-preview');
    const previewImage = document.getElementById('preview-image');
    const fileInput = document.getElementById('evidence-upload');
    
    preview.style.display = 'none';
    previewImage.src = '';
    fileInput.value = '';
}

// 新增查核項目
function addInspectionItem() {
    // 驗證表單
    if (!validateInspectionForm()) return;
    
    // 獲取表單數據
    const categories = Array.from(document.getElementById('inspection-category').selectedOptions).map(option => ({
        value: option.value,
        text: option.text
    }));
    
    const method = document.getElementById('inspection-method').value;
    const item = document.getElementById('inspection-item').value;
    const opinion = document.getElementById('deficiency-opinion').value;
    
    // 獲取圖片數據
    let imageData = null;
    const previewImage = document.getElementById('preview-image');
    if (previewImage.src) {
        imageData = previewImage.src;
    }
    
    // 獲取查核人員
    const inspectors = Array.from(document.querySelectorAll('#selected-inspectors .selected-item')).map(item => ({
        value: item.dataset.value,
        text: item.textContent.trim().replace('×', '').trim()
    }));
    
    // 創建查核項目對象
    const inspectionItem = {
        id: Date.now(), // 使用時間戳作為唯一ID
        categories,
        method,
        item,
        opinion,
        imageData,
        inspectors,
        deficiencyType: '缺失意見' // 預設值
    };
    
    // 添加到查核項目列表
    inspectionItems.push(inspectionItem);
    
    // 更新UI
    renderInspectionItems();
    
    // 重置表單
    resetInspectionForm();
    
    // 顯示成功訊息
    alert('查核項目已新增');
}

// 驗證查核資料表單
function validateInspectionForm() {
    // 移除所有錯誤訊息
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.form-group').forEach(el => el.classList.remove('error'));
    
    let isValid = true;
    
    // 檢查查核類別
    const categories = document.getElementById('inspection-category');
    if (categories.selectedOptions.length === 0) {
        showError(categories.closest('.form-group'), '請至少選擇一個查核類別');
        isValid = false;
    }
    
    // 檢查查核方法
    const method = document.getElementById('inspection-method');
    if (method.value.trim() === '') {
        showError(method.closest('.form-group'), '請填寫查核方法');
        isValid = false;
    } else if (method.value.length > 300) {
        showError(method.closest('.form-group'), '查核方法不可超過300字');
        isValid = false;
    }
    
    // 檢查查核項目
    const item = document.getElementById('inspection-item');
    if (item.value.trim() === '') {
        showError(item.closest('.form-group'), '請填寫查核項目');
        isValid = false;
    } else if (item.value.length > 300) {
        showError(item.closest('.form-group'), '查核項目不可超過300字');
        isValid = false;
    }
    
    // 檢查缺失意見
    const opinion = document.getElementById('deficiency-opinion');
    if (opinion.value.trim() === '') {
        showError(opinion.closest('.form-group'), '請填寫缺失意見');
        isValid = false;
    } else if (opinion.value.length > 500) {
        showError(opinion.closest('.form-group'), '缺失意見不可超過500字');
        isValid = false;
    }
    
    // 檢查佐證資料
    const previewImage = document.getElementById('preview-image');
    if (!previewImage.src) {
        showError(document.querySelector('.file-upload').closest('.form-group'), '請上傳佐證圖片');
        isValid = false;
    }
    
    return isValid;
}

// 重置查核資料表單
function resetInspectionForm() {
    document.getElementById('inspection-category').selectedIndex = -1;
    document.getElementById('selected-categories').innerHTML = '';
    document.getElementById('inspection-method').value = '';
    document.getElementById('method-char-count').textContent = '0';
    document.getElementById('inspection-item').value = '';
    document.getElementById('item-char-count').textContent = '0';
    document.getElementById('deficiency-opinion').value = '';
    document.getElementById('opinion-char-count').textContent = '0';
    removeImage();
    
    // 移除所有錯誤訊息
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.form-group').forEach(el => el.classList.remove('error'));
}

// 渲染查核項目列表
function renderInspectionItems() {
    const container = document.getElementById('inspection-items-container');
    container.innerHTML = '';
    
    inspectionItems.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'inspection-item-card';
        card.dataset.id = item.id;
        
        // 創建卡片標題和操作按鈕
        const header = document.createElement('div');
        header.className = 'inspection-item-header';
        
        const title = document.createElement('div');
        title.className = 'inspection-item-title';
        title.textContent = `查核項目 ${index + 1}: ${item.categories.map(c => c.text).join(', ')}`;
        
        const actions = document.createElement('div');
        actions.className = 'inspection-item-actions';
        actions.innerHTML = `
            <button type="button" class="btn secondary" onclick="toggleInspectionItem(${item.id})">
                <i class="fas fa-chevron-down"></i> 展開
            </button>
            <button type="button" class="btn secondary" onclick="editInspectionItem(${item.id})">
                <i class="fas fa-edit"></i> 編輯
            </button>
            <button type="button" class="btn secondary" onclick="deleteInspectionItem(${item.id})">
                <i class="fas fa-trash"></i> 刪除
            </button>
        `;
        
        header.appendChild(title);
        header.appendChild(actions);
        
        // 創建卡片內容
        const content = document.createElement('div');
        content.className = 'inspection-item-content';
        
        // 查核類別
        const categoryField = document.createElement('div');
        categoryField.className = 'inspection-item-field';
        categoryField.innerHTML = `
            <div class="inspection-item-field-label">查核類別</div>
            <div class="tag-list">
                ${item.categories.map(category => `<div class="tag">${category.text}</div>`).join('')}
            </div>
        `;
        
        // 查核方法
        const methodField = document.createElement('div');
        methodField.className = 'inspection-item-field';
        methodField.innerHTML = `
            <div class="inspection-item-field-label">查核方法</div>
            <div class="inspection-item-field-value">${item.method}</div>
        `;
        
        // 查核項目
        const itemField = document.createElement('div');
        itemField.className = 'inspection-item-field';
        itemField.innerHTML = `
            <div class="inspection-item-field-label">查核項目</div>
            <div class="inspection-item-field-value">${item.item}</div>
        `;
        
        // 缺失意見
        const opinionField = document.createElement('div');
        opinionField.className = 'inspection-item-field';
        opinionField.innerHTML = `
            <div class="inspection-item-field-label">缺失意見</div>
            <div class="inspection-item-field-value">${item.opinion}</div>
        `;
        
        // 佐證圖片
        const imageField = document.createElement('div');
        imageField.className = 'inspection-item-field';
        imageField.innerHTML = `
            <div class="inspection-item-field-label">佐證資料</div>
            ${item.imageData ? `<img src="${item.imageData}" alt="佐證圖片" style="max-width: 200px; max-height: 200px; cursor: pointer;" onclick="showImageModal('${item.imageData}')">` : '無'}
        `;
        
        // 添加所有欄位到內容區域
        content.appendChild(categoryField);
        content.appendChild(methodField);
        content.appendChild(itemField);
        content.appendChild(opinionField);
        content.appendChild(imageField);
        
        // 將標題和內容添加到卡片
        card.appendChild(header);
        card.appendChild(content);
        
        // 添加卡片到容器
        container.appendChild(card);
    });
}

// 切換查核項目卡片的展開/收合狀態
function toggleInspectionItem(id) {
    const card = document.querySelector(`.inspection-item-card[data-id="${id}"]`);
    const button = card.querySelector('.inspection-item-actions button:first-child');
    
    if (card.classList.contains('expanded')) {
        card.classList.remove('expanded');
        button.innerHTML = '<i class="fas fa-chevron-down"></i> 展開';
    } else {
        card.classList.add('expanded');
        button.innerHTML = '<i class="fas fa-chevron-up"></i> 收合';
    }
}

// 編輯查核項目
function editInspectionItem(id) {
    const item = inspectionItems.find(item => item.id === id);
    if (!item) return;
    
    // 填充表單
    const categorySelect = document.getElementById('inspection-category');
    Array.from(categorySelect.options).forEach(option => {
        option.selected = item.categories.some(category => category.value === option.value);
    });
    
    // 更新已選類別
    const selectedCategories = document.getElementById('selected-categories');
    selectedCategories.innerHTML = '';
    item.categories.forEach(category => {
        const categoryItem = document.createElement('div');
        categoryItem.className = 'selected-item';
        categoryItem.dataset.value = category.value;
        categoryItem.innerHTML = `
            ${category.text}
            <span class="remove" onclick="removeSelectedItem('inspection-category', '${category.value}', this)">&times;</span>
        `;
        selectedCategories.appendChild(categoryItem);
    });
    
    // 填充其他欄位
    document.getElementById('inspection-method').value = item.method;
    document.getElementById('method-char-count').textContent = item.method.length;
    
    document.getElementById('inspection-item').value = item.item;
    document.getElementById('item-char-count').textContent = item.item.length;
    
    document.getElementById('deficiency-opinion').value = item.opinion;
    document.getElementById('opinion-char-count').textContent = item.opinion.length;
    
    // 顯示圖片
    if (item.imageData) {
        const preview = document.getElementById('image-preview');
        const previewImage = document.getElementById('preview-image');
        
        previewImage.src = item.imageData;
        preview.style.display = 'block';
    }
    
    // 刪除原項目
    deleteInspectionItem(id, false);
    
    // 滾動到表單頂部
    document.getElementById('inspection-form').scrollIntoView({ behavior: 'smooth' });
}

// 刪除查核項目
function deleteInspectionItem(id, showConfirm = true) {
    if (showConfirm && !confirm('確定要刪除此查核項目嗎？')) {
        return;
    }
    
    inspectionItems = inspectionItems.filter(item => item.id !== id);
    renderInspectionItems();
}

// 更新總表
function updateSummaryTable() {
    const tableBody = document.getElementById('summary-table-body');
    tableBody.innerHTML = '';
    
    inspectionItems.forEach((item, index) => {
        const row = document.createElement('tr');
        
        // 序號
        const indexCell = document.createElement('td');
        indexCell.textContent = index + 1;
        
        // 查核類別
        const categoryCell = document.createElement('td');
        const categoryTags = document.createElement('div');
        categoryTags.className = 'tag-list';
        categoryTags.innerHTML = item.categories.map(category => `<div class="tag">${category.text}</div>`).join('');
        categoryCell.appendChild(categoryTags);
        
        // 查核方法
        const methodCell = document.createElement('td');
        methodCell.textContent = item.method;
        
        // 缺失項目
        const itemCell = document.createElement('td');
        itemCell.textContent = item.item;
        
        // 缺失意見
        const opinionCell = document.createElement('td');
        opinionCell.textContent = item.opinion;
        
        // 缺失分類
        const typeCell = document.createElement('td');
        const typeSelect = document.createElement('select');
        typeSelect.innerHTML = `
            <option value="deficiency-opinion" ${item.deficiencyType === '缺失意見' ? 'selected' : ''}>缺失意見</option>
        `;
        typeSelect.addEventListener('change', function() {
            item.deficiencyType = this.options[this.selectedIndex].text;
        });
        typeCell.appendChild(typeSelect);
        
        // 查核人員
        const inspectorCell = document.createElement('td');
        inspectorCell.textContent = item.inspectors.map(inspector => inspector.text).join(', ');
        
        // 佐證
        const evidenceCell = document.createElement('td');
        if (item.imageData) {
            const img = document.createElement('img');
            img.src = item.imageData;
            img.alt = '佐證圖片';
            img.className = 'table-image-preview';
            img.onclick = function() {
                showImageModal(item.imageData);
            };
            evidenceCell.appendChild(img);
        } else {
            evidenceCell.textContent = '無';
        }
        
        // 操作
        const actionCell = document.createElement('td');
        actionCell.className = 'table-actions';
        actionCell.innerHTML = `
            <button type="button" class="edit" title="編輯" onclick="editInspectionItemFromTable(${item.id})">
                <i class="fas fa-edit"></i>
            </button>
            <button type="button" class="delete" title="刪除" onclick="deleteInspectionItemFromTable(${item.id})">
                <i class="fas fa-trash"></i>
            </button>
        `;
        
        // 添加所有單元格到行
        row.appendChild(indexCell);
        row.appendChild(categoryCell);
        row.appendChild(methodCell);
        row.appendChild(itemCell);
        row.appendChild(opinionCell);
        row.appendChild(typeCell);
        row.appendChild(inspectorCell);
        row.appendChild(evidenceCell);
        row.appendChild(actionCell);
        
        // 添加行到表格
        tableBody.appendChild(row);
    });
}

// 從總表編輯查核項目
function editInspectionItemFromTable(id) {
    goToStep(2);
    setTimeout(() => {
        editInspectionItem(id);
    }, 300);
}

// 從總表刪除查核項目
function deleteInspectionItemFromTable(id) {
    if (confirm('確定要刪除此查核項目嗎？')) {
        deleteInspectionItem(id, false);
        updateSummaryTable();
    }
}

// 顯示圖片模態框
function showImageModal(src) {
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-image');
    
    modal.style.display = 'block';
    modalImg.src = src;
}

// 關閉圖片模態框
function closeImageModal() {
    document.getElementById('image-modal').style.display = 'none';
}

// 匯出PDF
function exportToPDF() {
    alert('PDF匯出功能已觸發，實際應用中會產生A4橫向PDF檔案');
    // 實際應用中，這裡會調用PDF生成庫（如jsPDF）來生成PDF
}

// 儲存草稿
function saveDraft() {
    // 在實際應用中，這裡會將數據保存到localStorage或發送到伺服器
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    document.getElementById('last-saved-time').textContent = formattedDate;
    document.getElementById('last-saved').style.display = 'block';
    
    draftSaved = true;
    
    // 顯示成功訊息
    alert('草稿已儲存');
}

// 完成流程
function completeProcess() {
    // 驗證意見結果表單
    const statementDate = document.getElementById('statement-date');
    const statementDeadline = document.getElementById('statement-deadline');
    const statementDocNumber = document.getElementById('statement-document-number');
    
    // 移除所有錯誤訊息
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.form-group').forEach(el => el.classList.remove('error'));
    
    let isValid = true;
    
    if (statementDate.value === '') {
        showError(statementDate.closest('.form-group'), '請選擇陳述發文日期');
        isValid = false;
    }
    
    if (statementDeadline.value === '') {
        showError(statementDeadline.closest('.form-group'), '請選擇陳述期限');
        isValid = false;
    }
    
    if (statementDocNumber.value.trim() === '') {
        showError(statementDocNumber.closest('.form-group'), '請填寫陳述發文文號');
        isValid = false;
    }
    
    if (!isValid) return;
    
    // 生成報表編號
    const reportNumber = 'ENV-' + new Date().getFullYear() + '-' + Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    document.getElementById('report-number').textContent = reportNumber;
    
    // 顯示成功頁面
    document.getElementById('success-page').style.display = 'block';
}

// 關閉模態框的通用函數
window.onclick = function(event) {
    const modal = document.getElementById('image-modal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
    
    const successModal = document.getElementById('success-page');
    if (event.target === successModal) {
        successModal.style.display = 'none';
    }
};

// 設置當前日期的最大值為今天
const today = new Date().toISOString().split('T')[0];
document.querySelectorAll('input[type="date"]').forEach(input => {
    input.max = today;
});