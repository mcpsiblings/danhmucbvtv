function extractTags(text) {
    if (!text) return { pests: "", crops: "" };
    let parts = text.split(';');
    let pestsSet = new Set();
    let cropsSet = new Set();
    
    parts.forEach(part => {
        let subparts = part.split('/');
        if (subparts.length >= 2) {
            let pestPart = subparts[0].trim();
            if (pestPart.includes(':')) pestPart = pestPart.split(':').pop().trim();
            pestPart.split(',').forEach(p => { if(p.trim()) pestsSet.add(p.trim()) });
            
            let cropPart = subparts[1].trim();
            cropPart.split(',').forEach(c => { if(c.trim()) cropsSet.add(c.trim()) });
        }
    });
    
    return { pests: Array.from(pestsSet).join(', '), crops: Array.from(cropsSet).join(', ') };
}

$(document).ready(function() {
    let table = $('#bvtvTable').DataTable({
        language: { 
            url: 'https://cdn.datatables.net/plug-ins/1.13.6/i18n/vi.json',
            search: "" 
        },
        pageLength: 15,
        lengthMenu: [15, 30, 50, 100, 500],
        order: [],
        deferRender: true,
        initComplete: function() {
            $('#bvtvTable_info').detach().appendTo('#tableHeaderInfo');
            $('#bvtvTable_length').detach().prependTo('#tableHeaderInfo');
            $('#bvtvTable_length select').addClass('form-select form-select-sm');
        },
        drawCallback: function() {
            let api = this.api();
            let searchTerm = $('#customSearchInput').val().trim();
            
            if(searchTerm.length > 0) {
                $('#btnClearSearch').fadeIn();
            } else {
                $('#btnClearSearch').fadeOut();
            }
            
            if ($('#tableHeaderInfo').is(':empty')) {
                $('#bvtvTable_info').detach().appendTo('#tableHeaderInfo');
                $('#bvtvTable_length').detach().prependTo('#tableHeaderInfo');
                $('#bvtvTable_length select').addClass('form-select form-select-sm');
            }

            api.column(3, {page: 'current'}).nodes().each(function(cell) {
                let originalText = $(cell).text();
                if (searchTerm) {
                    let terms = searchTerm.split(/\s+/).filter(t => t.length > 0);
                    let regexStr = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
                    let regex = new RegExp("(" + regexStr + ")", "gi");
                    let newHtml = originalText.replace(regex, "<span class='highlight-red'>$1</span>");
                    $(cell).html(newHtml);
                } else {
                    $(cell).html(`<span class="quick-filter" title="Click để tìm tất cả">${originalText}</span>`);
                }
            });
        }
    });

    function applySearch() {
        let val = $('#customSearchInput').val().trim();
        let colIdx = $('#searchColumnSelect').val();

        table.search('').columns().search('');

        if (val === "") {
            table.draw();
            return;
        }

        if (colIdx === "all") {
            table.search(val).draw();
        } else {
            table.column(parseInt(colIdx)).search(val).draw();
        }
    }

    $('#customSearchInput').on('keyup change', function() {
        applySearch();
    });

    $('#searchColumnSelect').on('change', function() {
        applySearch();
    });

    // Nút Xóa Bộ Lọc
    $('#btnClearSearch').click(function() {
        $('#customSearchInput').val('');
        $('#searchColumnSelect').val('all');
        table.search('').columns().search('').draw();
    });

    // SỰ KIỆN QUICK FILTER: Đưa về chế độ "Tìm tất cả các trường" để quét chính xác nội dung vừa bấm trên toàn bảng
    $('#bvtvTable tbody').on('click', '.quick-filter', function(e) {
        let textToFilter = $(this).text().trim();
        if(textToFilter) {
            table.search('').columns().search('');
            $('#searchColumnSelect').val('all'); 
            $('#customSearchInput').val(textToFilter);
            table.search(textToFilter).draw();
            $('html, body').animate({ scrollTop: $("#tableCard").offset().top - 20 }, 300);
        }
        e.stopPropagation();
    });

    $('#bvtvTable tbody').on('click', '.company-link', function(e) {
        let company = $(this).data('company');
        let website = $(this).data('website');
        
        $('#modalCompName').text(company);
        
        if (website && website.trim() !== '') {
            let webUrl = website.startsWith('http') ? website : 'https://' + website;
            $('#btnFindWebsite').attr('href', webUrl).html(`<i class="fas fa-globe me-2 text-success"></i> 1. Truy cập Website chính thức`);
        } else {
            let webQuery = encodeURIComponent('trang chủ website ' + company);
            $('#btnFindWebsite').attr('href', 'https://www.google.com/search?q=' + webQuery).html(`<i class="fas fa-globe me-2 text-success"></i> 1. Tìm Website chính thức của công ty`);
        }
        
        let taxQuery = encodeURIComponent(company);
        $('#btnFindTax').attr('href', 'https://masothue.com/Search/?q=' + taxQuery);
        
        $('#btnFilterCompany').off('click').on('click', function() {
            $('#companyModal').modal('hide'); 
            table.search('').columns().search('');
            $('#searchColumnSelect').val('5'); 
            $('#customSearchInput').val(company);
            table.column(5).search(company).draw();
            $('html, body').animate({ scrollTop: $("#tableCard").offset().top - 20 }, 300);
        });

        let compModal = new bootstrap.Modal(document.getElementById('companyModal'));
        compModal.show();
        e.stopPropagation();
    });

    $('#bvtvTable tbody').on('click', '.product-link', function() {
        let name = $(this).data('name');
        let active = $(this).data('active');
        let cat = $(this).data('cat');
        let pests = $(this).data('pests') || "Không xác định";
        let crops = $(this).data('crops') || "Không xác định";
        let company = $(this).data('company');

        $('#modalName').text(name);
        $('#modalActive').text(active);
        $('#modalCat').text(cat);
        $('#modalPests').text(pests);
        $('#modalCrops').text(crops);
        $('#modalCompany').text(company);

        let searchQuery = encodeURIComponent('Thuốc BVTV ' + name);
        $('#btnGoogleSearch').attr('href', 'https://www.google.com/search?q=' + searchQuery);
        $('#btnGoogleImage').attr('href', 'https://www.google.com/search?tbm=isch&q=' + searchQuery);

        let productModal = new bootstrap.Modal(document.getElementById('productModal'));
        productModal.show();
    });

    Papa.parse("dmbvtv.csv", {
        download: true,
        header: true,
        skipEmptyLines: true,
        delimiter: ";",
        complete: function(results) {
            const data = results.data;
            let mainCategory = "";
            let subCategory = "";
            let tableData = [];

            data.forEach(row => {
                let tradeName = row['TÊN THƯƠNG PHẨM (TRADE NAME)'];
                let activeIng = row['HOẠT CHẤT/ THUỐC BẢO VỆ THỰC VẬT KỸ THUẬT (COMMON NAME)'];
                let company = row['TỔ CHỨC ĐỀ NGHỊ ĐĂNG KÝ (APPLICANT)'];
                let website = row['WEBSITE'] ? row['WEBSITE'] : "";
                let tt = row['TT'] ? String(row['TT']).trim() : "";

                if (!tradeName || tradeName.trim() === '') {
                    if (tt.match(/^(I\.|II\.|III\.|IV|V\.|VI\.)/)) {
                        mainCategory = tt; subCategory = ""; 
                    } else if (tt.match(/^[1-8]\./)) {
                        subCategory = tt;
                    }
                } else {
                    let currentCategory = subCategory ? `${mainCategory} - ${subCategory}` : mainCategory;
                    let tags = extractTags(row['ĐỐI TƯỢNG PHÒNG TRỪ (PEST/ CROP)']);
                    
                    let linkHtml = `<span class="product-link" data-name="${tradeName}" data-active="${activeIng}" data-cat="${currentCategory}" data-pests="${tags.pests}" data-crops="${tags.crops}" data-company="${company}">
                        <i class="fas fa-pills me-1"></i> ${tradeName}
                    </span>`;

                    let activeHtml = `<span class="quick-filter text-success fw-bold" title="Lọc">${activeIng}</span>`;
                    let cropHtml = `<span class="quick-filter text-success fw-bold" title="Lọc">${tags.crops}</span>`;
                    let companyHtml = `<span class="company-link" data-company="${company}" data-website="${website}" title="Xem thông tin Công ty">
                        <i class="fas fa-building me-1"></i> ${company}
                    </span>`;

                    tableData.push([ linkHtml, activeHtml, currentCategory, tags.pests, cropHtml, companyHtml ]);
                }
            });
            
            $('#totalCount').text(tableData.length.toLocaleString('vi-VN'));

            table.rows.add(tableData).draw(); 
            $('#loadingScreen').hide();
            $('#tableCard').fadeIn(); 
        },
        error: function(err) {
            $('#loadingScreen').html(`<div class="alert alert-danger">Không tìm thấy file <b>dmbvtv.csv</b> cùng thư mục! Hãy kiểm tra lại.</div>`);
        }
    });
});