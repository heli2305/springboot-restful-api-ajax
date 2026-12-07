const basePath = contextPath.endsWith('/') ? contextPath.slice(0, -1) : contextPath;
let categoriesCache = [];

function escapeHtml(text) {
    if (text === null || text === undefined) {
        return '';
    }
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showCategoryAlert(message, type) {
    const html = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${escapeHtml(message)}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>`;
    $('#categoryAlert').html(html);
}

function getErrorMessage(xhr, fallback) {
    if (xhr.responseJSON && xhr.responseJSON.message) {
        return xhr.responseJSON.message;
    }
    return fallback;
}

function loadCategories() {
    $.ajax({
        url: basePath + '/api/category',
        type: 'GET',
        dataType: 'json',
        success: function (res) {
            categoriesCache = res.body || [];
            renderCategoryTable(categoriesCache);
        },
        error: function (xhr) {
            showCategoryAlert(getErrorMessage(xhr, 'Không thể tải danh sách Category'), 'danger');
        }
    });
}

function renderCategoryTable(categories) {
    const $tbody = $('#categoryTableBody');
    if (!categories.length) {
        $tbody.html('<tr><td colspan="4" class="text-center text-muted py-4">Chưa có Category nào</td></tr>');
        return;
    }

    const rows = categories.map(function (cat) {
        const iconHtml = cat.icon
            ? `<img src="${basePath}/uploads/${encodeURIComponent(cat.icon)}" alt="${escapeHtml(cat.categoryName)}" class="rounded border" style="width: 56px; height: 56px; object-fit: cover;">`
            : '<span class="text-muted small">Không có</span>';

        return `
            <tr>
                <td>${cat.categoryId}</td>
                <td>${iconHtml}</td>
                <td>${escapeHtml(cat.categoryName)}</td>
                <td class="text-end">
                    <button type="button" class="btn btn-sm btn-outline-warning me-1 btn-edit-category" data-id="${cat.categoryId}" title="Sửa">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-danger btn-delete-category" data-id="${cat.categoryId}" title="Xóa">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>`;
    });
    $tbody.html(rows.join(''));
}

function openCreateCategoryModal() {
    $('#addCategoryForm')[0].reset();
    bootstrap.Modal.getOrCreateInstance(document.getElementById('createCategoryModal')).show();
}

function openEditCategoryModal(categoryId) {
    const cat = categoriesCache.find(c => c.categoryId === categoryId);
    if (!cat) {
        return;
    }
    $('#editCategoryId').val(cat.categoryId);
    $('#editCategoryIdPreview').text('#' + cat.categoryId);
    $('#editCategoryName').val(cat.categoryName);
    $('#editCategoryIcon').val('');

    if (cat.icon) {
        $('#editCategoryIconPreview').html(
            `<img src="${basePath}/uploads/${encodeURIComponent(cat.icon)}" alt="Icon hiện tại" class="rounded border" style="width: 64px; height: 64px; object-fit: cover;">`
        );
    } else {
        $('#editCategoryIconPreview').html('<span class="text-muted small">Chưa có icon</span>');
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('updateCategoryModal')).show();
}

$(document).ready(function () {
    loadCategories();

    $('#addCategoryForm').on('submit', function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        $.ajax({
            url: basePath + '/api/category/addCategory',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            success: function (res) {
                bootstrap.Modal.getOrCreateInstance(document.getElementById('createCategoryModal')).hide();
                showCategoryAlert(res.message || 'Thêm Category thành công', 'success');
                loadCategories();
            },
            error: function (xhr) {
                showCategoryAlert(getErrorMessage(xhr, 'Thêm Category thất bại'), 'danger');
            }
        });
    });

    $(document).on('click', '.btn-edit-category', function () {
        const id = Number($(this).data('id'));
        openEditCategoryModal(id);
    });

    $('#updateCategoryForm').on('submit', function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        $.ajax({
            url: basePath + '/api/category/updateCategory',
            type: 'PUT',
            data: formData,
            processData: false,
            contentType: false,
            success: function (res) {
                bootstrap.Modal.getOrCreateInstance(document.getElementById('updateCategoryModal')).hide();
                showCategoryAlert(res.message || 'Cập nhật Category thành công', 'success');
                loadCategories();
            },
            error: function (xhr) {
                showCategoryAlert(getErrorMessage(xhr, 'Cập nhật Category thất bại'), 'danger');
            }
        });
    });

    $(document).on('click', '.btn-delete-category', function () {
        const id = Number($(this).data('id'));
        if (!confirm('Bạn có chắc chắn muốn xóa Category này không?')) {
            return;
        }
        $.ajax({
            url: basePath + '/api/category/deleteCategory?categoryId=' + id,
            type: 'DELETE',
            success: function (res) {
                showCategoryAlert(res.message || 'Xóa Category thành công', 'success');
                loadCategories();
            },
            error: function (xhr) {
                showCategoryAlert(getErrorMessage(xhr, 'Xóa Category thất bại'), 'danger');
            }
        });
    });
});
