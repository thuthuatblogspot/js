/* TKB Admin Orders v5.4.4 - Hỗ trợ 34 tỉnh/thành + Tách riêng Ghi chú đơn hàng */
(function (global) {
  'use strict';

  var FALLBACK_34 = (global.TKB_PROVINCES_34 && global.TKB_PROVINCES_34.length)
    ? global.TKB_PROVINCES_34
    : [
        'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên',
        'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa',
        'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình',
        'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
        'Thái Nguyên', 'Thanh Hóa', 'TP. Cần Thơ', 'TP. Đà Nẵng', 'TP. Hà Nội',
        'TP. Hải Phòng', 'TP. Hồ Chí Minh', 'TP. Huế', 'Tuyên Quang', 'Vĩnh Long'
      ];

  function normalizeProvince(val) {
    if (global.TKBProvinceHelper && typeof global.TKBProvinceHelper.normalize === 'function') {
      var res = global.TKBProvinceHelper.normalize(val);
      if (res) return res;
    }
    if (!val) return '';
    var s = String(val).trim().toLowerCase();
    for (var i = 0; i < FALLBACK_34.length; i++) {
      if (FALLBACK_34[i].toLowerCase() === s) return FALLBACK_34[i];
    }
    return '';
  }

  function renderProvinceOptions(selectEl, selectedVal) {
    if (!selectEl) return;
    if (global.TKBProvinceHelper && typeof global.TKBProvinceHelper.populateSelect === 'function') {
      global.TKBProvinceHelper.populateSelect(selectEl, selectedVal);
      return;
    }
    var norm = normalizeProvince(selectedVal);
    var opts = ['<option value="">-- Chọn tỉnh / thành phố (34) --</option>'];
    for (var i = 0; i < FALLBACK_34.length; i++) {
      var p = FALLBACK_34[i];
      opts.push('<option value="' + p + '"' + (p === norm ? ' selected' : '') + '>' + p + '</option>');
    }
    selectEl.innerHTML = opts.join('');
    if (norm) selectEl.value = norm;
  }

  function pickFirstNonEmpty(obj, keys) {
    if (!obj || typeof obj !== 'object') return '';
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var parts = k.split('.');
      var cur = obj;
      for (var j = 0; j < parts.length; j++) {
        cur = cur && cur[parts[j]];
      }
      if (cur !== undefined && cur !== null && String(cur).trim() !== '') {
        return String(cur).trim();
      }
    }
    return '';
  }

  function extractOrderFields(order) {
    var o = order || {};
    var rawProvince = pickFirstNonEmpty(o, [
      'province', 'provinceName', 'city', 'cityName', 'tinhThanh', 'tinh',
      'customer.province', 'customer.city', 'shipping.province', 'shipping.city',
      'raw.province', 'raw.provinceName', 'raw.city', 'raw.tinhThanh',
      'raw.customer.province', 'raw.shipping.province'
    ]);

    var rawAddress = pickFirstNonEmpty(o, [
      'address', 'shippingAddress', 'diaChi', 'customer.address',
      'shipping.address', 'raw.address', 'raw.shippingAddress', 'raw.diaChi'
    ]);

    var rawNote = pickFirstNonEmpty(o, [
      'orderNote', 'note', 'ghiChu', 'customerNote', 'shippingNote',
      'raw.orderNote', 'raw.note', 'raw.ghiChu'
    ]);

    // Nếu địa chỉ có chứa đuôi tỉnh/thành mà chưa có province
    var province = normalizeProvince(rawProvince);
    var address = rawAddress;
    if (!province && rawAddress) {
      var segments = rawAddress.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      for (var i = segments.length - 1; i >= 0; i--) {
        var found = normalizeProvince(segments[i]);
        if (found) {
          province = found;
          segments.splice(i, 1);
          address = segments.join(', ');
          break;
        }
      }
    }

    // Tách ghi chú nếu lỡ gộp trong chuỗi địa chỉ dạng "(Ghi chú: ...)" hoặc "Ghi chú: ..."
    var orderNote = rawNote;
    if (!orderNote && address) {
      var m = address.match(/(?:\(|\[)?(?:ghi\s*ch[uú]|note)\s*:\s*([^)\]]+)(?:\)|\])?$/i);
      if (m) {
        orderNote = m[1].trim();
        address = address.replace(m[0], '').replace(/[,\s]+$/, '').trim();
      }
    }

    return {
      province: province,
      address: address,
      orderNote: orderNote
    };
  }

  function bindOrderDetailForm(order) {
    var fields = extractOrderFields(order);
    var provinceSelect = document.querySelector('#tkb-od-edit-province, [name="province"]');
    var addressInput = document.querySelector('#tkb-od-edit-address, [name="address"]');
    var noteInput = document.querySelector('#tkb-od-edit-order-note, [name="orderNote"]');

    // Tự động tạo ô Ghi chú đơn hàng ngay dưới Địa chỉ chi tiết nếu HTML chưa có
    if (!noteInput && addressInput && addressInput.parentNode) {
      var wrap = document.createElement('div');
      wrap.className = 'tkb-order-note-wrap';
      wrap.style.marginTop = '10px';
      wrap.innerHTML =
        '<label for="tkb-od-edit-order-note" style="display:block;font-weight:600;margin-bottom:4px;">Ghi chú đơn hàng</label>' +
        '<textarea id="tkb-od-edit-order-note" name="orderNote" rows="2" placeholder="Nhập ghi chú giao hàng, xuất hóa đơn, yêu cầu riêng..." style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></textarea>';
      addressInput.parentNode.appendChild(wrap);
      noteInput = wrap.querySelector('#tkb-od-edit-order-note');
    }

    renderProvinceOptions(provinceSelect, fields.province);
    if (addressInput) addressInput.value = fields.address;
    if (noteInput) noteInput.value = fields.orderNote;
  }

  function collectOrderFormPayload(basePayload) {
    var payload = Object.assign({}, basePayload || {});
    var provinceSelect = document.querySelector('#tkb-od-edit-province, [name="province"]');
    var addressInput = document.querySelector('#tkb-od-edit-address, [name="address"]');
    var noteInput = document.querySelector('#tkb-od-edit-order-note, [name="orderNote"]');

    var province = normalizeProvince(provinceSelect ? provinceSelect.value : payload.province);
    var address = addressInput ? addressInput.value.trim() : (payload.address || '');
    var orderNote = noteInput ? noteInput.value.trim() : (payload.orderNote || '');

    payload.province = province;
    payload.provinceName = province;
    payload.city = province;
    payload.address = address;
    payload.orderNote = orderNote;
    payload.note = orderNote;
    return payload;
  }

  global.TKBAdminOrders = Object.assign(global.TKBAdminOrders || {}, {
    version: '5.4.4',
    normalizeProvince: normalizeProvince,
    renderProvinceOptions: renderProvinceOptions,
    extractOrderFields: extractOrderFields,
    bindOrderDetailForm: bindOrderDetailForm,
    collectOrderFormPayload: collectOrderFormPayload
  });
})(window);
