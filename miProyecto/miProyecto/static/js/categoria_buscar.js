document.addEventListener('DOMContentLoaded', function() {
    
    // --- LÓGICA DE BÚSQUEDA Y ORDENAMIENTO ---
    const searchInput = document.getElementById('buscar-categoria');
    const tableBody = document.getElementById('categoria-table-body');
    const tableHead = document.querySelector('.table thead');
    let searchTimeout = null;
    
    // Variables de estado para la ordenación
    let currentSortBy = 'nombre';
    let currentOrder = 'asc';

    function refreshTable() {
        const query = searchInput.value;
        fetch(`/administracion/categorias/ajax/?buscar=${encodeURIComponent(query)}&sort_by=${currentSortBy}&order=${currentOrder}`)
            .then(response => response.text())
            .then(html => {
                tableBody.innerHTML = html;
            })
            .catch(error => console.error('Error al actualizar la tabla:', error));
    }
    
    function updateSortIndicators() {
        tableHead.querySelectorAll('.sort-indicator').forEach(span => {
            span.textContent = '';
        });
        const activeHeader = tableHead.querySelector(`.sortable-header[data-sort="${currentSortBy}"]`);
        if (activeHeader) {
            const indicator = activeHeader.querySelector('.sort-indicator');
            indicator.textContent = currentOrder === 'asc' ? ' ▼' : ' ▲';
        }
    }

    // Ordenamiento al hacer clic en los encabezados
    tableHead.addEventListener('click', function(event) {
        const target = event.target.closest('.sortable-header');
        if (!target) return;

        const sortBy = target.dataset.sort;
        if (currentSortBy === sortBy) {
            currentOrder = currentOrder === 'asc' ? 'desc' : 'asc';
        } else {
            currentSortBy = sortBy;
            currentOrder = 'asc';
        }
        updateSortIndicators();
        refreshTable();
    });

    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(refreshTable, 300);
    });


    // --- LÓGICA PARA EL OFF-CANVAS (MODIFICADA) ---
    const offcanvasElement = document.getElementById('categoria-offcanvas');
    const offcanvasTitle = offcanvasElement.querySelector('.offcanvas-title');
    const offcanvasBody = offcanvasElement.querySelector('.offcanvas-body');
    const bsOffcanvas = new bootstrap.Offcanvas(offcanvasElement);

    // 1. Abrir el off-canvas y cargar el contenido (form o confirmación)
    document.body.addEventListener('click', function(event) {
        const target = event.target.closest('.btn-open-offcanvas');
        if (!target) return;

        const url = target.dataset.url;
        
        // Determinar el título basado en la URL
        if (url.includes('editar')) {
            offcanvasTitle.textContent = 'Editar Categoría';
        } else if (url.includes('eliminar')) {
            offcanvasTitle.textContent = 'Eliminar Categoría';
        } else {
            offcanvasTitle.textContent = 'Nueva Categoría';
        }
        
        offcanvasBody.innerHTML = '<div class="d-flex justify-content-center align-items-center h-100"><div class="spinner-border" role="status"><span class="visually-hidden">Loading...</span></div></div>';

        fetch(url, {
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
        .then(response => response.text())
        .then(html => {
            offcanvasBody.innerHTML = html;
        })
        .catch(error => {
            console.error('Error al cargar el contenido:', error);
            offcanvasBody.innerHTML = '<p class="text-danger">Error al cargar el contenido. Intente de nuevo.</p>';
        });
    });

    // 2. Enviar los formularios (crear/editar/eliminar) desde el off-canvas
    offcanvasBody.addEventListener('submit', function(event) {
        // Ahora escucha por cualquiera de los dos IDs de formulario
        if (event.target.id !== 'categoria-form' && event.target.id !== 'categoria-delete-form') return;
        
        event.preventDefault();
        const form = event.target;
        const url = form.action;
        const formData = new FormData(form);

        fetch(url, {
            method: 'POST',
            body: formData,
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
        .then(response => {
            if (response.ok) {
                return response.json();
            } else {
                // Esto maneja los errores de validación del formulario de edición/creación
                return response.text().then(html => {
                    throw new Error(html);
                });
            }
        })
        .then(data => {
            if (data.success) {
                bsOffcanvas.hide();
                refreshTable();
            }
        })
        .catch(error => {
            // Si el error contiene HTML (error de validación), lo renderiza.
            // Si no, muestra un error genérico.
            if (error.message.includes('<form')) {
                 offcanvasBody.innerHTML = error.message;
            } else {
                console.error('Error en el envío del formulario:', error);
            }
        });
    });
});