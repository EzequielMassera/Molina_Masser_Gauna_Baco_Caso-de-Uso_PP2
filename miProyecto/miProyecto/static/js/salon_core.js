/**
 * @file salon_core.js
 * @description Módulo principal del sistema de gestión de salón. Actúa como el "cerebro" 
 * de la aplicación, manteniendo el estado global y proporcionando funcionalidades
 * compartidas para los demás módulos.
 * @author LuzMolinete
 * @version 1.0
 */

const SalonCore = (() => {
    /**
     * Variables compartidas que se expondrán a otros módulos
     */
    let elements = {};
    let state = {
        currentZonaId: null,  // ID de la zona actualmente visualizada
        isEditMode: false     // Indica si el modo de edición está activo
    };

    /**
     * Inicializa la aplicación captando todos los elementos DOM necesarios
     * y configurando los eventos básicos
     */
    function init() {
        // --- ELEMENTOS DEL DOM ---
        elements = {
            zonasNav: document.getElementById('zonas-nav'),            // Navegación de zonas
            salonContainer: document.getElementById('salon-container'), // Contenedor principal del salón
            gridContainer: document.getElementById('salon-grid-container'), // Grid donde se muestran las mesas
            editModeToggle: document.getElementById('edit-mode-toggle'), // Botón para activar/desactivar modo edición
            editModeIcon: document.getElementById('edit-mode-icon'),    // Ícono del botón de modo edición
            addZoneBtn: document.getElementById('add-zone-btn'),        // Botón para añadir nuevas zonas
            offcanvasElement: document.getElementById('form-offcanvas'), // Panel lateral para formularios
            offcanvasTitle: document.getElementById('offcanvas-title'),  // Título del panel lateral
            offcanvasBody: document.getElementById('offcanvas-body'),    // Cuerpo del panel lateral
            bsOffcanvas: new bootstrap.Offcanvas(document.getElementById('form-offcanvas')) // Instancia Bootstrap del offcanvas
        };

        // Inicializar estado - Captura la zona activa al cargar
        state.currentZonaId = elements.zonasNav?.querySelector('.nav-link.active')?.dataset.zonaId;

        // Configurar eventos básicos
        setupEventListeners();
    }

    /**
     * Configura los listeners para la navegación de zonas y otras funciones básicas
     */
    function setupEventListeners() {
        // Event listener para navegación entre zonas
        if (elements.zonasNav) {
            elements.zonasNav.addEventListener('click', handleZonasNavClick);
        }
        
        // Event listener para añadir nuevas zonas
        if (elements.addZoneBtn) {
            elements.addZoneBtn.addEventListener('click', function() {
                openOffcanvasForm('/principal/ajax/zonas/crear/', 'Crear Nueva Zona');
            });
        }

        // Event listener para procesar formularios en el panel lateral
        elements.offcanvasBody.addEventListener('submit', handleFormSubmit);
    }

    /**
     * Maneja los clics en la navegación de zonas, diferenciando entre
     * clic en pestaña de zona y clics en botones de edición/eliminación
     * @param {Event} event - Evento de clic
     */
    function handleZonasNavClick(event) {
        const zonaTabLink = event.target.closest('.zona-link');
        const editBtn = event.target.closest('.edit-zone-btn');
        const deleteBtn = event.target.closest('.delete-zone-btn');
        
        if (state.isEditMode) {
            // En modo edición, manejamos los botones de editar/eliminar zona
            if (editBtn) { 
                event.preventDefault(); 
                const zonaId = editBtn.dataset.zonaId || zonaTabLink?.dataset.zonaId;
                handleEditZone(zonaId); 
                return; 
            }
            if (deleteBtn) { 
                event.preventDefault(); 
                const zonaId = deleteBtn.dataset.zonaId || zonaTabLink?.dataset.zonaId;
                handleDeleteZone(zonaId); 
                return; 
            }
        }
        // Manejo de clic en pestaña para cambiar de zona
        if (zonaTabLink) { 
            event.preventDefault(); 
            handleZoneNav(zonaTabLink); 
        }
    }

    /**
     * Carga la zona seleccionada mediante AJAX y actualiza la visualización
     * @param {HTMLElement} zonaTab - Elemento de pestaña que contiene la zona a cargar
     */
    function handleZoneNav(zonaTab) {
        // Deseleccionar mesa si hay alguna seleccionada
        if (window.SalonEditMode && typeof window.SalonEditMode.deselectMesa === 'function') {
            window.SalonEditMode.deselectMesa();
        }
        
        // Actualizar ID de zona actual y cargar su contenido
        state.currentZonaId = zonaTab.dataset.zonaId;
        const url = `/principal/ajax/cargar_zona/${state.currentZonaId}/`;
        elements.gridContainer.style.opacity = '0.5'; // Efecto visual durante la carga
        
        // Cargar la zona mediante AJAX
        fetch(url)
            .then(response => response.ok ? response.text() : Promise.reject(response.status))
            .then(html => {
                // Actualizar el contenido del grid con la nueva zona
                elements.gridContainer.innerHTML = html;
                elements.gridContainer.style.opacity = '1';
                
                // Actualizar el estado de las pestañas de navegación
                elements.zonasNav.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
                zonaTab.classList.add('active');
                
                // Si estamos en modo edición, renderizar las celdas vacías
                if (state.isEditMode && window.SalonEditMode && typeof window.SalonEditMode.renderEmptyCells === 'function') {
                    window.SalonEditMode.renderEmptyCells();
                }
            })
            .catch(error => {
                console.error('Error al cargar la zona:', error);
                elements.gridContainer.style.opacity = '1';
                alert('Hubo un error al cargar la zona. Por favor, intenta nuevamente.');
            });
    }

    /**
     * Abre el formulario para editar una zona
     * @param {string} zonaId - ID de la zona a editar
     */
    function handleEditZone(zonaId) { 
        openOffcanvasForm(`/principal/ajax/zonas/editar/${zonaId}/`, 'Editar Zona'); 
    }
    
    /**
     * Abre el formulario para eliminar una zona
     * @param {string} zonaId - ID de la zona a eliminar
     */
    function handleDeleteZone(zonaId) { 
        openOffcanvasForm(`/principal/ajax/zonas/eliminar/${zonaId}/`, 'Eliminar Zona'); 
    }

    /**
     * Abre el panel lateral con un formulario cargado mediante AJAX
     * @param {string} url - URL para cargar el formulario
     * @param {string} title - Título a mostrar en el panel
     */
    function openOffcanvasForm(url, title) {
        elements.offcanvasTitle.textContent = title;
        elements.offcanvasBody.innerHTML = '<div class="d-flex justify-content-center"><div class="spinner-border" role="status"></div></div>';
        elements.bsOffcanvas.show();
        
        // Cargar el formulario mediante AJAX
        fetch(url)
            .then(response => response.ok ? response.text() : Promise.reject(response.status))
            .then(html => { 
                elements.offcanvasBody.innerHTML = html; 
            })
            .catch(error => {
                console.error('Error al cargar el formulario:', error);
                elements.offcanvasBody.innerHTML = `<div class="alert alert-danger">
                    Error al cargar el formulario. <button class="btn btn-link p-0" onclick="location.reload()">Reintentar</button>
                </div>`;
            });
    }

    /**
     * Maneja el envío de formularios mediante AJAX
     * @param {Event} event - Evento de envío del formulario
     */
    function handleFormSubmit(event) {
        const form = event.target;
        
        console.log('Form submitted:', form.id, 'URL:', form.action);
        
        // Filtrar formularios que no nos interesan
        if (!['zona-form', 'zona-delete-form', 'mesa-form', 'mesa-delete-form', 
             'pedido-iniciar-form', 'comanda-add-item-form'].includes(form.id)) {
            console.log('Formulario no manejado por AJAX:', form.id);
            return;
        }
        
        event.preventDefault();
        const url = form.action;
        const formData = new FormData(form);

        // Enviar formulario mediante AJAX
        fetch(url, {
            method: 'POST',
            body: formData,
            headers: { 
                'X-Requested-With': 'XMLHttpRequest', 
                'X-CSRFToken': getCookie('csrftoken') 
            }
        })
        .then(response => {
            // Para el formulario de comanda-add-item-form, necesitamos procesar los datos de manera diferente
            if (form.id === 'comanda-add-item-form') {
                return response.json().then(data => ({ok: response.ok, json: data}));
            }
            return response.ok ? response.json() : response.text().then(html => Promise.reject(html));
        })
        .then(data => {
            // Procesar formularios de comandas
            if (form.id === 'comanda-add-item-form') {
                if (data.ok && data.json.success) {
                    if (window.SalonPedidos && typeof window.SalonPedidos.handleComandaSuccess === 'function') {
                        window.SalonPedidos.handleComandaSuccess(form, data.json);
                    } else {
                        // Implementación de respaldo
                        form.reset();
                        const lista = document.getElementById('comanda-lista');
                        const sinProductos = document.getElementById('sin-productos');
                        if (sinProductos) sinProductos.remove();
                        lista.insertAdjacentHTML('beforeend', data.json.comanda_html);
                        document.getElementById('pedido-total').textContent = `$${data.json.total}`;
                    }
                } else {
                    alert('No se pudo añadir el producto.');
                }
                return;
            }

            elements.bsOffcanvas.hide();
            const activeTab = elements.zonasNav.querySelector('.nav-link.active');

            // IMPORTANTE: Manejo especial para actualizar la zona después de acciones que cambian estados
            // Procesar acciones según tipo de formulario o respuesta
            if (form.id === 'pedido-iniciar-form') {
                console.log('Pedido iniciado, abriendo detalle del pedido. URL del form:', form.action);
                console.log('Datos recibidos:', data);
                // Primero refrescamos la zona para que se actualice el estado de la mesa
                refreshCurrentZone();
                
                // Después de un breve retraso, abrimos el detalle del pedido
                setTimeout(() => {
                    // Extraemos correctamente el ID de la mesa de la URL del formulario
                    // La URL tiene formato: /principal/ajax/mesas/[mesaId]/accion/
                    const urlParts = form.action.split('/');
                    // El ID de la mesa está en la posición -3 (contando desde el final)
                    const mesaId = urlParts[urlParts.length - 3];
                    
                    console.log('Intentando abrir detalle para mesa:', mesaId);
                    if (mesaId && !isNaN(mesaId)) {
                        // Usamos el mismo URL para abrir la acción de mesa, que ahora mostrará
                        // el formulario de detalle de pedido porque la mesa ya está ocupada
                        openOffcanvasForm(`/principal/ajax/mesas/${mesaId}/accion/`, '');
                    }
                }, 300);
            } else if (data.action === 'refrescar_zona' || data.action === 'pedido_iniciado' || 
                form.id.includes('mesa')) {
                console.log('Refrescando zona después de acción:', data.action || form.id);
                
                // Añadimos un pequeño retraso para asegurar que los cambios en la BD se reflejen
                setTimeout(() => {
                    if (activeTab) activeTab.click();
                }, 100);
            } else if (form.id === 'zona-form') {
                console.log('Procesando respuesta de zona-form:', data);
                handleZonaFormSuccess(data);
            } else if (form.id === 'zona-delete-form') {
                console.log('Procesando respuesta de zona-delete-form:', data);
                handleZonaDeleteSuccess(data);
            }
        })
        .catch(errorHtml => {
            if (typeof errorHtml === 'string') {
                elements.offcanvasBody.innerHTML = errorHtml;
            } else {
                console.error("Error en la petición:", errorHtml);
            }
        });
    }

    /**
     * Maneja la respuesta exitosa al crear/editar una zona
     * @param {Object} data - Datos de respuesta del servidor
     */
    function handleZonaFormSuccess(data) {
        console.log('Procesando éxito de zona:', data);
        
        if (data.action === 'created') {
            // Crear nueva zona
            console.log('Creando nueva pestaña para zona:', data.zona.nombre);
            
            const newTab = document.createElement('li');
            newTab.className = 'nav-item';
            newTab.innerHTML = `
                <a class="nav-link zona-link d-flex justify-content-between align-items-center" data-zona-id="${data.zona.id}">
                    <span class="zone-name">${data.zona.nombre}</span>
                    <span class="zone-actions ms-3">
                        <i class="bi bi-pencil-fill text-primary edit-zone-btn" data-zona-id="${data.zona.id}"></i>
                        <i class="bi bi-trash-fill text-danger delete-zone-btn" data-zona-id="${data.zona.id}"></i>
                    </span>
                </a>
            `;
            
            // Insertar la nueva pestaña antes del botón "Añadir Zona"
            const addButtonLi = document.getElementById('add-zone-item')?.closest('li.nav-item') || 
                               elements.zonasNav.querySelector('li:last-child');
            
            if (addButtonLi) {
                elements.zonasNav.insertBefore(newTab, addButtonLi);
            } else {
                elements.zonasNav.appendChild(newTab);
            }
            
            // Activar automáticamente la nueva zona creada
            const newTabLink = newTab.querySelector('a');
            setTimeout(() => {
                console.log('Activando nueva zona automáticamente');
                newTabLink.click();
            }, 100);
            
        } else if (data.action === 'updated') {
            // Editar zona existente
            console.log('Actualizando zona existente:', data.zona.nombre);
            const existingTab = elements.zonasNav.querySelector(`[data-zona-id="${data.zona.id}"]`);
            
            if (existingTab) {
                // Actualizar el nombre en la pestaña
                const zoneNameElement = existingTab.querySelector('.zone-name');
                if (zoneNameElement) {
                    zoneNameElement.textContent = data.zona.nombre;
                }
                
                // Si esta zona estaba activa, recargar su contenido para reflejar cambios
                if (existingTab.classList.contains('active')) {
                    console.log('Zona activa editada, refrescando contenido');
                    setTimeout(() => {
                        refreshCurrentZone();
                    }, 100);
                }
            }
        }
    }

    /**
     * Maneja la respuesta exitosa al eliminar una zona
     * @param {Object} data - Datos de respuesta del servidor
     */
    function handleZonaDeleteSuccess(data) {
        const tabLink = elements.zonasNav.querySelector(`[data-zona-id="${data.zona_id}"]`);
        if (tabLink) {
            const activeTabWasDeleted = tabLink.classList.contains('active');
            tabLink.closest('li.nav-item').remove();
            if (activeTabWasDeleted) {
                // Si eliminamos la zona activa, activamos otra zona disponible
                const firstTab = elements.zonasNav.querySelector('.zona-link');
                if (firstTab) { 
                    firstTab.click(); 
                } else { 
                    elements.gridContainer.innerHTML = '<div class="text-center p-5">No hay zonas para mostrar.</div>'; 
                }
            }
        }
    }

    /**
     * Obtiene el valor de una cookie del navegador
     * @param {string} name - Nombre de la cookie
     * @returns {string} Valor de la cookie o null si no existe
     */
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    /**
     * Refresca la zona actualmente visualizada
     * Útil después de operaciones que modifican el estado de las mesas
     */
    function refreshCurrentZone() {
        const activeTab = elements.zonasNav.querySelector('.nav-link.active');
        if (activeTab) {
            setTimeout(() => {
                activeTab.click();
            }, 100);
        }
    }

    // API pública que exponemos para otros módulos
    return {
        init,                           // Inicializar el módulo
        getElements: () => elements,    // Obtener elementos DOM
        getState: () => state,          // Obtener estado actual
        setEditMode: (mode) => { state.isEditMode = mode; }, // Cambiar modo de edición
        openOffcanvasForm,              // Abrir formulario en panel lateral
        getCookie,                      // Obtener cookie
        refreshCurrentZone              // Refrescar zona actual
    };
})();

// Auto-inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    SalonCore.init();
    
    // Hacer que SalonCore esté disponible globalmente
    window.SalonCore = SalonCore;
});