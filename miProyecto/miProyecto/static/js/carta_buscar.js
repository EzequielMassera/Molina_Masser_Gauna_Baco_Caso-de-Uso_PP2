/**
 * Este archivo JS es necesario porque:
 * 1. Necesitamos actualizar la tabla de productos sin recargar la página
 * 2. Requiere manipulación del DOM para ordenación y filtrado dinámico
 * 3. Maneja la carga asíncrona de formularios en el offcanvas
 */

document.addEventListener('DOMContentLoaded', function() {
    
    const searchInput = document.getElementById('buscar-producto');
    const tableBody = document.getElementById('producto-table-body');
    const tableHead = document.querySelector('.table thead');
    const filterContainer = document.getElementById('filtros-categoria');
    let searchTimeout = null;
    
    // Variables de estado para los filtros y el orden
    let activeCategoryId = 'all';
    let currentSortBy = 'producto';
    let currentOrder = 'asc';

    function refreshTable() {
        const query = searchInput.value;
        const url = `/administracion/cartalista/ajax/?buscar=${encodeURIComponent(query)}&categoria=${encodeURIComponent(activeCategoryId)}&sort_by=${currentSortBy}&order=${currentOrder}`;
        
        fetch(url)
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

    // --- LÓGICA DE ORDENAMIENTO POR COLUMNA ---
    if (tableHead) {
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
    }

    // --- LÓGICA DE FILTRO POR BOTÓN ---
    if (filterContainer) {
        filterContainer.addEventListener('click', function(event) {
            const target = event.target.closest('.btn-filter-categoria');
            if (!target) return;

            filterContainer.querySelectorAll('.btn-filter-categoria').forEach(btn => {
                btn.classList.remove('active', 'btn-light');
                btn.classList.add('btn-outline-light');
            });
            target.classList.add('active', 'btn-light');
            target.classList.remove('btn-outline-light');

            activeCategoryId = target.dataset.categoryId;
            refreshTable();
        });
    }

    // --- LÓGICA DE BÚSQUEDA POR TEXTO ---
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(refreshTable, 300);
        });
    }

    // --- LÓGICA PARA EL OFF-CANVAS DE CARTA ---
    const offcanvasElement = document.getElementById('carta-offcanvas');
    
    if (offcanvasElement) {
        const offcanvasTitle = offcanvasElement.querySelector('.offcanvas-title');
        const offcanvasBody = offcanvasElement.querySelector('.offcanvas-body');
        const bsOffcanvas = new bootstrap.Offcanvas(offcanvasElement);

        // Delegación de eventos para botones de acción
        document.body.addEventListener('click', function(event) {
            const target = event.target.closest('.btn-open-carta-offcanvas');
            if (!target) return;

            const url = target.dataset.url;
            
            if (url.includes('editar')) {
                offcanvasTitle.textContent = 'Editar Producto';
            } else if (url.includes('borrar')) {
                offcanvasTitle.textContent = 'Eliminar Producto';
            } else {
                offcanvasTitle.textContent = 'Nuevo Producto';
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

        // Manejar envío de formularios mediante delegación de eventos
        offcanvasElement.addEventListener('submit', function(event) {
            if (event.target.id !== 'carta-form' && event.target.id !== 'carta-delete-form') return;
            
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
                    return response.text().then(html => {
                        throw new Error(html);
                    });
                }
            })
            .then(data => {
                if (data.success) {
                    bsOffcanvas.hide();
                    // Al guardar, refresca la tabla manteniendo el orden actual
                    updateSortIndicators(); 
                    refreshTable();
                }
            })
            .catch(error => {
                if (error.message.includes('<form')) {
                     offcanvasBody.innerHTML = error.message;
                } else {
                    console.error('Error en el envío del formulario:', error);
                }
            });
        });
    }
    
    // Inicia los indicadores de orden al cargar la página
    if (tableHead) {
        updateSortIndicators();
    }
});