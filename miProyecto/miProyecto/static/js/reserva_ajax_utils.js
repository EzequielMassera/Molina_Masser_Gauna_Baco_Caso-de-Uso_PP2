/**
 * @file reserva_ajax_utils.js
 * @description Utilidades AJAX para mejorar la actualización de reservas sin recargar páginas
 * @author Sistema Baco-Django
 * @version 1.0
 */

/**
 * Función para actualizar solo la tabla de reservas sin recargar la página
 * Como fallback, recarga la página si no hay endpoints específicos
 */
function actualizarTablaReservas() {
    // Por ahora, simplemente recargar la página inmediatamente
    // TODO: Implementar endpoint AJAX específico para la tabla
    console.log('Actualizando tabla de reservas...');
    location.reload();
}

/**
 * Función para actualizar los contadores de reservas
 * Como fallback, no hace nada por ahora
 */
function actualizarContadores() {
    // Los contadores se actualizarán con el reload
    // TODO: Implementar endpoint AJAX específico para contadores
    console.log('Contadores se actualizarán con el reload de la tabla');
}

/**
 * Función para cerrar offcanvas de manera consistente
 */
function cerrarOffcanvasReserva(offcanvasId) {
    const offcanvasElement = document.getElementById(offcanvasId);
    if (offcanvasElement) {
        const offcanvasInstance = bootstrap.Offcanvas.getInstance(offcanvasElement);
        if (offcanvasInstance) {
            offcanvasInstance.hide();
        }
    }
}

/**
 * Función para mostrar feedback visual en filas actualizadas
 */
function resaltarFilaActualizada(reservaId) {
    const fila = document.querySelector(`tr[data-reserva-id="${reservaId}"]`);
    if (fila) {
        // Agregar efecto visual temporal
        fila.style.backgroundColor = '#d4edda'; // Verde claro
        fila.style.transition = 'background-color 0.3s ease';
        
        // Remover el efecto después de 3 segundos
        setTimeout(() => {
            fila.style.backgroundColor = '';
        }, 3000);
    }
}

/**
 * Función para obtener el token CSRF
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
 * Función para actualizar específicamente una fila de reserva en la tabla
 */
function actualizarFilaReserva(reservaId, datosReserva) {
    const fila = document.querySelector(`tr[data-reserva-id="${reservaId}"]`);
    if (!fila) {
        console.warn(`No se encontró la fila para la reserva ID: ${reservaId}`);
        return false;
    }

    try {
        // Actualizar celdas específicas según los datos recibidos
        if (datosReserva.estado) {
            const estadoCell = fila.querySelector('.estado-reserva');
            if (estadoCell) {
                estadoCell.innerHTML = `<span class="badge bg-${getEstadoBadgeClass(datosReserva.estado)}">${datosReserva.estado}</span>`;
            }
        }

        if (datosReserva.mesa) {
            const mesaCell = fila.querySelector('.mesa-reserva');
            if (mesaCell) {
                mesaCell.textContent = `Mesa ${datosReserva.mesa}`;
            }
        }

        // Resaltar la fila actualizada
        resaltarFilaActualizada(reservaId);
        
        console.log(`Fila actualizada para reserva ID: ${reservaId}`);
        return true;
    } catch (error) {
        console.error('Error actualizando fila de reserva:', error);
        return false;
    }
}

/**
 * Función auxiliar para obtener la clase CSS del badge según el estado
 */
function getEstadoBadgeClass(estado) {
    const clases = {
        'cancelada': 'danger',
        'completada': 'success',
        'expirada': 'warning',
        'pendiente': 'primary'
    };
    return clases[estado] || 'secondary';
}

console.log('Utilidades AJAX de reservas cargadas correctamente');