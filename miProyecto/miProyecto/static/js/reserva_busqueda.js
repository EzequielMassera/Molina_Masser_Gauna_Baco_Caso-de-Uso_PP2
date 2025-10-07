/**
 * Script para búsqueda AJAX en tiempo real en la lista de reservas
 * Utiliza el sistema de notificaciones campanita de base.html
 */

console.log('Script reserva_busqueda.js cargado');

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM completamente cargado - reserva_busqueda.js');
    
    // Elementos del DOM - con validación
    const searchInput = document.getElementById('search-input');
    const fechaInput = document.getElementById('fecha-input');
    const estadoInput = document.getElementById('estado-input');
    const tableContainer = document.getElementById('table-container');
    const searchIndicator = document.getElementById('search-indicator');
    const resultsCounter = document.getElementById('results-counter');
    const resultsCount = document.getElementById('results-count');
    
    // Validar que los elementos críticos existan
    if (!tableContainer) {
        console.error('Error: No se encontró el contenedor de la tabla (table-container)');
        return;
    }
    
    // Variables para el debounce
    let searchTimeout;
    let currentRequest;
    
    // Función para mostrar el indicador de búsqueda
    function showSearchIndicator() {
        if (searchIndicator) {
            searchIndicator.classList.remove('d-none');
        }
        if (resultsCounter) {
            resultsCounter.classList.add('d-none');
        }
        if (tableContainer) {
            tableContainer.classList.add('searching');
        }
    }
    
    // Función para ocultar el indicador de búsqueda
    function hideSearchIndicator() {
        if (searchIndicator) {
            searchIndicator.classList.add('d-none');
        }
        if (tableContainer) {
            tableContainer.classList.remove('searching');
        }
    }
    
    // Función para actualizar el contador de resultados
    function updateResultsCounter(count) {
        if (resultsCount && count !== undefined) {
            resultsCount.textContent = `${count} reserva${count !== 1 ? 's' : ''} encontrada${count !== 1 ? 's' : ''}`;
        }
        if (resultsCounter) {
            if (count !== undefined) {
                resultsCounter.classList.remove('d-none');
            } else {
                resultsCounter.classList.add('d-none');
            }
        }
    }
    
    // Función para actualizar las estadísticas
    function updateEstadisticas(estadisticas) {
        if (estadisticas) {
            const contadorPendientes = document.getElementById('count-pendiente');
            const contadorCompletadas = document.getElementById('count-completada');
            const contadorCanceladas = document.getElementById('count-cancelada');
            const contadorExpiradas = document.getElementById('count-expirada');
            
            if (contadorPendientes) contadorPendientes.textContent = estadisticas.pendientes;
            if (contadorCompletadas) contadorCompletadas.textContent = estadisticas.completadas;
            if (contadorCanceladas) contadorCanceladas.textContent = estadisticas.canceladas;
            if (contadorExpiradas) contadorExpiradas.textContent = estadisticas.expiradas;
        }
    }
    
    // Función principal de búsqueda AJAX
    function performSearch() {
        // Cancelar búsqueda anterior si existe
        if (currentRequest) {
            currentRequest.abort();
        }
        
        // Mostrar indicador de búsqueda
        showSearchIndicator();
        
        // Obtener valores de los campos (con validación)
        const searchValue = searchInput ? searchInput.value.trim() : '';
        const fechaValue = fechaInput ? fechaInput.value : '';
        const estadoValue = estadoInput ? estadoInput.value : '';
        
        // Construir parámetros de búsqueda
        const params = new URLSearchParams();
        if (searchValue) params.append('search', searchValue);
        if (fechaValue) params.append('fecha', fechaValue);
        if (estadoValue) params.append('estado', estadoValue);
        
        console.log('Realizando búsqueda con parámetros:', params.toString());
        
        // Realizar petición AJAX
        currentRequest = fetch(`/reservas/buscar/?${params.toString()}`, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            }
        });
        
        currentRequest
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Error HTTP: ${response.status} - ${response.statusText}`);
                }
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    // Actualizar la tabla con los nuevos resultados
                    tableContainer.innerHTML = data.html;
                    
                    // Actualizar contador de resultados
                    updateResultsCounter(data.count);
                    
                    // Actualizar estadísticas
                    updateEstadisticas(data.estadisticas);
                    
                    // Ocultar indicador de búsqueda
                    hideSearchIndicator();
                    
                    console.log(`Búsqueda completada: ${data.count} resultados`);
                } else {
                    throw new Error(data.error || 'Error desconocido en la búsqueda');
                }
            })
            .catch(error => {
                if (error.name !== 'AbortError') {
                    console.error('Error en la búsqueda:', error);
                    hideSearchIndicator();
                    
                    // Intentar parsear respuesta como texto para más detalles
                    let errorMessage = error.message || 'Error al realizar la búsqueda';
                    
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('error', 'Error en la búsqueda: ' + errorMessage);
                    }
                    
                    // Mostrar mensaje de error en la tabla
                    tableContainer.innerHTML = `
                        <div class="alert alert-danger" role="alert">
                            <i class="bi bi-exclamation-triangle me-2"></i>
                            <strong>Error al realizar la búsqueda:</strong><br>
                            ${errorMessage}<br>
                            <small class="text-muted">Por favor, inténtalo de nuevo o contacta al administrador.</small>
                        </div>
                    `;
                }
            })
            .finally(() => {
                currentRequest = null;
            });
    }
    
    // Función con debounce para la búsqueda por texto
    function debouncedSearch() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(performSearch, 300); // 300ms de retraso
    }
    
    // Event listeners con validación
    if (searchInput) {
        searchInput.addEventListener('input', debouncedSearch);
        
        // Limpiar búsqueda cuando se borra todo el texto
        searchInput.addEventListener('keyup', function(e) {
            if (e.target.value === '' && e.key === 'Backspace') {
                debouncedSearch();
            }
        });
        console.log('Event listener configurado para búsqueda de texto');
    } else {
        console.warn('Advertencia: Campo de búsqueda de texto no encontrado');
    }
    
    if (fechaInput) {
        fechaInput.addEventListener('change', performSearch);
        console.log('Event listener configurado para búsqueda por fecha');
    } else {
        console.warn('Advertencia: Campo de búsqueda por fecha no encontrado');
    }
    
    if (estadoInput) {
        estadoInput.addEventListener('change', performSearch);
        console.log('Event listener configurado para búsqueda por estado');
    } else {
        console.warn('Advertencia: Campo de búsqueda por estado no encontrado');
    }
    
    // Función para limpiar todos los filtros
    function clearAllFilters() {
        if (searchInput) searchInput.value = '';
        if (fechaInput) fechaInput.value = '';
        if (estadoInput) estadoInput.value = '';
        performSearch();
    }
    
    // Conectar con el botón limpiar filtros existente en el HTML
    const btnLimpiarFiltros = document.getElementById('btn-limpiar-filtros');
    if (btnLimpiarFiltros) {
        btnLimpiarFiltros.addEventListener('click', clearAllFilters);
    } else {
        // Añadir botón de limpiar dinámicamente (fallback)
        const formBusqueda = document.getElementById('form-busqueda');
        if (formBusqueda) {
            const clearButton = document.createElement('button');
            clearButton.type = 'button';
            clearButton.className = 'btn btn-outline-secondary btn-sm';
            clearButton.innerHTML = '<i class="bi bi-x-circle me-1"></i>Limpiar filtros';
            clearButton.addEventListener('click', clearAllFilters);
            
            // Añadir el botón al final del formulario
            const buttonContainer = document.createElement('div');
            buttonContainer.className = 'col-12 text-end mt-2';
            buttonContainer.appendChild(clearButton);
            formBusqueda.appendChild(buttonContainer);
        }
    }
    
    // Búsqueda inicial si hay parámetros en la URL (para mantener estado al recargar)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('search') || urlParams.has('fecha') || urlParams.has('estado')) {
        console.log('Realizando búsqueda inicial basada en parámetros de URL:', urlParams.toString());
        setTimeout(performSearch, 100);
    } else {
        console.log('No hay parámetros de búsqueda en la URL, mostrando todas las reservas');
    }
    
    console.log('Sistema de búsqueda AJAX inicializado');
});

// Función para obtener el token CSRF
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