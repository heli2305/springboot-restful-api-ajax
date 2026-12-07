const basePath = contextPath.endsWith('/') ? contextPath.slice(0, -1) : contextPath;
let productsCache = [];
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

function showProductAlert(message, type) {
    const html = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${escapeHtml(message)}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>`;
    $('#productAlert').html(html);
}

function getErrorMessage(xhr, fallback) {
    if (xhr.responseJSON && xhr.responseJSON.message) {
        return xhr.responseJSON.message;
    }
    return fallback;
}

function formatNumber(value) {
    return Number(value).toLocaleString('vi-VN');
}

function loadCategoryOptions() {
    return $.ajax({
        url: basePath + '/api/category',
        type: 'GET',
        dataType: 'json',
        success: function (res) {
            categoriesCache = res.body || [];
            const optionsHtml = categoriesCache.length
                ? categoriesCache.map(c => `<option value="${c.categoryId}">${escapeHtml(c.categoryName)}</option>`).join('')
                : '<option value="">Chưa có Category</option>';
            $('#newProductCategory').html(optionsHtml);
            $('#editProductCategory').html(optionsHtml);
        }
    });
}

function loadProducts() {
    $.ajax({
        url: basePath + '/api/product',
        type: 'GET',
        dataType: 'json',
        success: function (res) {
            productsCache = res.body || [];
            renderProductTable(productsCache);
        },
        error: function (xhr) {
            showProductAlert(getErrorMessage(xhr, 'Không thể tải danh sách Product'), 'danger');
        }
    });
}

function renderProductTable(products) {
    const $tbody = $('#productTableBody');
    if (!products.length) {
        $tbody.html('<tr><td colspan="9" class="text-center text-muted py-4">Chưa có Product nào</td></tr>');
        return;
    }

    const rows = products.map(function (p) {
        const imageHtml = p.images
            ? `<img src="${basePath}/uploads/${encodeURIComponent(p.images)}" alt="${escapeHtml(p.productName)}" class="rounded border" style="width: 56px; height: 56px; object-fit: cover;">`
            : '<span class="text-muted small">Không có</span>';

        const categoryName = p.category ? escapeHtml(p.category.categoryName) : '<span class="text-muted">-</span>';
        const statusBadge = p.status === 1
            ? '<span class="badge text-bg-success">Đang bán</span>'
            : '<span class="badge text-bg-secondary">Ngừng bán</span>';

        return `
            <tr>
                <td>${p.productId}</td>
                <td>${imageHtml}</td>
                <td>${escapeHtml(p.productName)}</td>
                <td>${categoryName}</td>
                <td class="text-end">${formatNumber(p.unitPrice)}</td>
                <td class="text-end">${p.discount}%</td>
                <td class="text-end">${p.quantity}</td>
                <td>${statusBadge}</td>
                <td class="text-end">
                    <button type="button" class="btn btn-sm btn-outline-warning me-1 btn-edit-product" data-id="${p.productId}" title="Sửa">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-danger btn-delete-product" data-id="${p.productId}" title="Xóa">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>`;
    });
    $tbody.html(rows.join(''));
}

function openCreateProductModal() {
    $('#addProductForm')[0].reset();
    loadCategoryOptions().always(function () {
        bootstrap.Modal.getOrCreateInstance(document.getElementById('createProductModal')).show();
    });
}

function openEditProductModal(productId) {
    const product = productsCache.find(p => p.productId === productId);
    if (!product) {
        return;
    }

    loadCategoryOptions().always(function () {
        $('#editProductId').val(product.productId);
        $('#editProductName').val(product.productName);
        $('#editProductPrice').val(product.unitPrice);
        $('#editProductDiscount').val(product.discount);
        $('#editProductQuantity').val(product.quantity);
        $('#editProductStatus').val(String(product.status));
        $('#editProductDescription').val(product.description);
        $('#editProductImage').val('');

        if (product.category && product.category.categoryId) {
            $('#editProductCategory').val(String(product.category.categoryId));
        }

        if (product.images) {
            $('#editProductImagePreview').html(
                `<img src="${basePath}/uploads/${encodeURIComponent(product.images)}" alt="Ảnh hiện tại" class="rounded border" style="width: 64px; height: 64px; object-fit: cover;">`
            );
        } else {
            $('#editProductImagePreview').html('<span class="text-muted small">Chưa có ảnh</span>');
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById('updateProductModal')).show();
    });
}

$(document).ready(function () {
    loadCategoryOptions();
    loadProducts();

    $('#addProductForm').on('submit', function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        $.ajax({
            url: basePath + '/api/product/addProduct',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            success: function (res) {
                bootstrap.Modal.getOrCreateInstance(document.getElementById('createProductModal')).hide();
                showProductAlert(res.message || 'Thêm Product thành công', 'success');
                loadProducts();
            },
            error: function (xhr) {
                showProductAlert(getErrorMessage(xhr, 'Thêm Product thất bại'), 'danger');
            }
        });
    });

    $(document).on('click', '.btn-edit-product', function () {
        const id = Number($(this).data('id'));
        openEditProductModal(id);
    });

    $('#updateProductForm').on('submit', function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        $.ajax({
            url: basePath + '/api/product/updateProduct',
            type: 'PUT',
            data: formData,
            processData: false,
            contentType: false,
            success: function (res) {
                bootstrap.Modal.getOrCreateInstance(document.getElementById('updateProductModal')).hide();
                showProductAlert(res.message || 'Cập nhật Product thành công', 'success');
                loadProducts();
            },
            error: function (xhr) {
                showProductAlert(getErrorMessage(xhr, 'Cập nhật Product thất bại'), 'danger');
            }
        });
    });

    $(document).on('click', '.btn-delete-product', function () {
        const id = Number($(this).data('id'));
        if (!confirm('Bạn có chắc chắn muốn xóa Product này không?')) {
            return;
        }
        $.ajax({
            url: basePath + '/api/product/deleteProduct?productId=' + id,
            type: 'DELETE',
            success: function (res) {
                showProductAlert(res.message || 'Xóa Product thành công', 'success');
                loadProducts();
            },
            error: function (xhr) {
                showProductAlert(getErrorMessage(xhr, 'Xóa Product thất bại'), 'danger');
            }
        });
    });
});
