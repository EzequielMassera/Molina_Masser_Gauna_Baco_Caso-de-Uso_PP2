/**
 * @file salon_edit_mode.js
 * @description Módulo que maneja todas las funcionalidades relacionadas con
 * el modo de edición del salón, incluyendo la creación, edición, eliminación y 
 * posicionamiento de mesas.
 * @author LuzMolinete
 * @version 1.0
 * @requires salon_core.js
 */

const SalonEditMode = (() => {
    // Variables locales del módulo
    let elements;      // Elementos DOM compartidos desde SalonCore
    let state;         // Estado compartido desde SalonCore
    let selectedMesa = null;  // Mesa seleccionada para mover

    /**
     * Inicializa el módulo de edición
     * Depende de que SalonCore ya esté inicializado
     */
    function init() {
        // Verificamos que SalonCore esté disponible
        if (!window.SalonCore) {
            console.error('SalonCore debe estar inicializado antes que SalonEditMode');
            return;
        }

        // Obtenemos los elementos y estado compartidos desde SalonCore
        elements = window.SalonCore.getElements();
        state = window.SalonCore.getState();
        
        // Configuramos el botón de modo edición
        if (elements.editModeToggle) {
            elements.editModeToggle.addEventListener('click', toggleEditMode);
        }

        // Añadir manejador de eventos para interacciones con mesas y celdas vacías
        if (elements.gridContainer) {
            elements.gridContainer.addEventListener('click', handleGridClick);
        }
    }

    /**
     * Alterna entre el modo normal y el modo edición
     * Actualiza la UI según el modo activo
     */
    function toggleEditMode() {
        state.isEditMode = !state.isEditMode;
        window.SalonCore.setEditMode(state.isEditMode);
        document.body.classList.toggle('edit-mode-active', state.isEditMode);
        elements.salonContainer.classList.toggle('edit-mode-active', state.isEditMode);

        if (state.isEditMode) {
            // Activar modo edición
            elements.editModeIcon.className = 'bi bi-unlock-fill';
            elements.editModeToggle.className = 'btn btn-primary';
            elements.editModeToggle.title = 'Desactivar Modo Edición';
            renderEmptyCells();
        } else {
            // Desactivar modo edición
            elements.editModeIcon.className = 'bi bi-lock-fill';
            elements.editModeToggle.className = 'btn btn-outline-secondary';
            elements.editModeToggle.title = 'Activar Modo Edición';
            clearEmptyCells();
            deselectMesa();
        }
    }

    /**
     * Maneja los clics en el grid del salón para interactuar con mesas y celdas vacías
     * @param {Event} event - Evento de clic
     */
    function handleGridClick(event) {
        const mesaCard = event.target.closest('.mesa-card');
        const emptyCell = event.target.closest('.empty-cell');
        const editMesaBtn = event.target.closest('.edit-mesa-btn');
        const deleteMesaBtn = event.target.closest('.delete-mesa-btn');

        if (state.isEditMode) {
            // En modo edición, manejamos los botones y selección de mesas
            if (editMesaBtn && mesaCard) { 
                handleEditMesa(mesaCard.dataset.mesaId); 
                return; 
            }
            if (deleteMesaBtn && mesaCard) { 
                handleDeleteMesa(mesaCard.dataset.mesaId); 
                return; 
            }
            if (mesaCard) { 
                handleSelectMesa(mesaCard); 
            }
            if (emptyCell) { 
                handleEmptyCellClick(emptyCell); 
            }
        } else {
            // En modo normal, el clic en una mesa abre la acción correspondiente
            if (mesaCard) {
                handleMesaClick(mesaCard.dataset.mesaId);
            }
        }
    }

    /**
     * Abre el formulario para editar una mesa
     * @param {string} mesaId - ID de la mesa a editar
     */
    function handleEditMesa(mesaId) { 
        window.SalonCore.openOffcanvasForm(`/principal/ajax/mesas/editar/${mesaId}/`, 'Editar Mesa'); 
    }
    
    /**
     * Abre el formulario para eliminar una mesa
     * @param {string} mesaId - ID de la mesa a eliminar
     */
    function handleDeleteMesa(mesaId) { 
        window.SalonCore.openOffcanvasForm(`/principal/ajax/mesas/eliminar/${mesaId}/`, 'Eliminar Mesa'); 
    }
    
    /**
     * Abre el formulario de acción para una mesa (en modo normal)
     * @param {string} mesaId - ID de la mesa para acción
     */
    function handleMesaClick(mesaId) {
        window.SalonCore.openOffcanvasForm(`/principal/ajax/mesas/${mesaId}/accion/`, 'Acción de Mesa');
    }

    /**
     * Maneja el clic en una celda vacía del grid
     * Si hay una mesa seleccionada, la mueve a esa posición
     * Si no, crea una nueva mesa en esa posición
     * @param {HTMLElement} cell - Elemento de celda vacía
     */
    function handleEmptyCellClick(cell) {
        if (selectedMesa) {
            // Si hay una mesa seleccionada, la movemos a esta celda
            const mesaId = selectedMesa.dataset.mesaId;
            const newX = cell.dataset.x;
            const newY = cell.dataset.y;
            const url = '/principal/ajax/mesas/mover/';
            
            // Enviar petición para mover la mesa
            fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': window.SalonCore.getCookie('csrftoken')
                },
                body: JSON.stringify({ mesa_id: mesaId, x: newX, y: newY })
            })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => {
                if(data.success) {
                    deselectMesa();
                    // Recargamos la zona para ver el cambio
                    window.SalonCore.refreshCurrentZone();
                }
            })
            .catch(() => alert('Error al mover la mesa.'));
        } else {
            // Si no hay mesa seleccionada, creamos una nueva
            const url = `/principal/ajax/mesas/crear/?zona_id=${state.currentZonaId}&x=${cell.dataset.x}&y=${cell.dataset.y}`;
            window.SalonCore.openOffcanvasForm(url, 'Crear Nueva Mesa');
        }
    }

    /**
     * Selecciona una mesa para moverla
     * Si ya estaba seleccionada, la deselecciona
     * @param {HTMLElement} mesaCard - Elemento de la mesa a seleccionar
     */
    function handleSelectMesa(mesaCard) {
        if (selectedMesa === mesaCard) {
            deselectMesa();
        } else {
            deselectMesa();
            selectedMesa = mesaCard;
            selectedMesa.classList.add('selected');
            elements.salonContainer.classList.add('mesa-move-pending');
        }
    }

    /**
     * Deselecciona la mesa actualmente seleccionada
     */
    function deselectMesa() {
        if (selectedMesa) {
            selectedMesa.classList.remove('selected');
        }
        selectedMesa = null;
        elements.salonContainer.classList.remove('mesa-move-pending');
    }

    /**
     * Renderiza celdas vacías en el grid para permitir la creación y posicionamiento de mesas
     * Únicamente visible en modo edición
     */
    function renderEmptyCells() {
        clearEmptyCells();
        const salonGrid = elements.gridContainer.querySelector('.salon-grid');
        if (!salonGrid) return;
        
        // Obtener dimensiones del grid desde CSS o usar valores por defecto
        const gridColumns = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--grid-columns')) || 10;
        const gridRows = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--grid-rows')) || 8;
        
        // Crear celdas vacías en posiciones donde no hay mesas
        for (let y = 1; y <= gridRows; y++) {
            for (let x = 1; x <= gridColumns; x++) {
                const mesaExistente = salonGrid.querySelector(`.mesa-card[style*="grid-column: ${x};"][style*="grid-row: ${y};"]`);
                if (!mesaExistente) {
                    const cell = document.createElement('div');
                    cell.className = 'empty-cell';
                    cell.style.gridColumn = x;
                    cell.style.gridRow = y;
                    cell.dataset.x = x;
                    cell.dataset.y = y;
                    salonGrid.appendChild(cell);
                }
            }
        }
    }

    /**
     * Elimina todas las celdas vacías del grid
     */
    function clearEmptyCells() {
        elements.gridContainer.querySelectorAll('.empty-cell').forEach(cell => cell.remove());
    }

    // API pública del módulo
    return {
        init,             // Inicializar el módulo
        renderEmptyCells, // Renderizar celdas vacías
        clearEmptyCells,  // Limpiar celdas vacías
        deselectMesa      // Deseleccionar mesa
    };
})();

// Auto-inicializar cuando el DOM esté listo y SalonCore ya exista
document.addEventListener('DOMContentLoaded', function() {
    // Esperamos un momento para asegurarnos de que SalonCore esté cargado
    setTimeout(() => {
        if (window.SalonCore) {
            window.SalonEditMode = SalonEditMode;
            SalonEditMode.init();
        } else {
            console.error('Error: SalonCore no está disponible para SalonEditMode');
        }
    }, 100);
});