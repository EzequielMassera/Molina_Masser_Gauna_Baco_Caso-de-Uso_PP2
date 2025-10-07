/**
 * Script para validación de reservas en tiempo real
 * Utiliza el sistema de notificaciones campanita de base.html
 */

console.log('Script reserva_validacion.js cargado');

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM completamente cargado - reserva_validacion.js');
    
    // Buscar formularios de reserva
    const form = document.querySelector('#reserva-form, form[action*="reserva"]');
    if (!form) {
        console.log('No se encontró formulario de reserva en esta página');
        return;
    }

    const mesaSelect = form.querySelector('select[name="mesa"]');
    const fechaInput = form.querySelector('input[name="fecha_reserva"]');
    const horaInput = form.querySelector('input[name="hora_reserva"]');
    
    // Buscar el contenedor de mensajes existente o crear uno
    let alertContainer = form.querySelector('#form-messages-container');
    if (!alertContainer) {
        alertContainer = document.createElement('div');
        alertContainer.id = 'form-messages-container';
        alertContainer.className = 'mb-3';
        form.insertBefore(alertContainer, form.firstChild);
    }

    function mostrarErrorCampo(campo, mensaje) {
        // Limpiar errores previos del campo
        const fieldContainer = campo.closest('.mb-3, .col-md-6');
        const errorExistente = fieldContainer.querySelector('.error-campo-validacion');
        if (errorExistente) {
            errorExistente.remove();
        }
        
        // Crear nuevo mensaje de error
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-campo-validacion text-danger small mt-1';
        errorDiv.innerHTML = `<i class="bi bi-exclamation-triangle me-1"></i>${mensaje}`;
        
        // Agregar después del campo
        campo.parentNode.appendChild(errorDiv);
        
        // Agregar clase de error al campo
        campo.classList.add('is-invalid');
    }

    function limpiarErrorCampo(campo) {
        const fieldContainer = campo.closest('.mb-3, .col-md-6');
        const errorExistente = fieldContainer.querySelector('.error-campo-validacion');
        if (errorExistente) {
            errorExistente.remove();
        }
        campo.classList.remove('is-invalid');
    }

    function mostrarAlertaValidacion(tipo, mensaje) {
        // Limpiar alertas previas de validación en tiempo real
        const alertasValidacion = alertContainer.querySelectorAll('.alerta-validacion');
        alertasValidacion.forEach(alerta => alerta.remove());

        // Crear nueva alerta
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${tipo} alerta-validacion`;
        alertDiv.innerHTML = `<i class="bi bi-${tipo === 'danger' ? 'exclamation-triangle' : 'info-circle'} me-2"></i>${mensaje}`;
        
        alertContainer.appendChild(alertDiv);

        // Auto-remover después de 5 segundos
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    function validarFechaHora() {
        const fecha = fechaInput?.value;
        const hora = horaInput?.value;
        
        if (!fecha || !hora) return true; // No validar si no hay datos
        
        const ahora = new Date();
        const fechaSeleccionada = new Date(fecha + 'T' + hora);
        const hoyStr = ahora.toISOString().split('T')[0];
        
        // Validar fecha
        if (fecha < hoyStr) {
            mostrarErrorCampo(fechaInput, 'La fecha de reserva no puede ser anterior al día de hoy.');
            return false;
        } else {
            limpiarErrorCampo(fechaInput);
        }
        
        // Validar hora si es para hoy
        if (fecha === hoyStr) {
            const horaActual = ahora.getHours() * 60 + ahora.getMinutes();
            const horaSeleccionada = parseInt(hora.split(':')[0]) * 60 + parseInt(hora.split(':')[1]);
            
            if (horaSeleccionada <= horaActual + 30) { // 30 minutos de anticipación mínima
                mostrarErrorCampo(horaInput, 'La hora de reserva debe ser al menos 30 minutos después de la hora actual.');
                return false;
            } else {
                limpiarErrorCampo(horaInput);
            }
        } else {
            limpiarErrorCampo(horaInput);
        }
        
        return true;
    }

    function validarDisponibilidad() {
        const mesa = mesaSelect?.value;
        const fecha = fechaInput?.value;
        const hora = horaInput?.value;

        // Limpiar alertas previas de validación en tiempo real
        const alertasValidacion = alertContainer.querySelectorAll('.alerta-validacion');
        alertasValidacion.forEach(alerta => alerta.remove());

        // Primero validar fecha y hora
        if (!validarFechaHora()) {
            return;
        }

        if (!mesa || !fecha || !hora) {
            return; // No validar si no hay datos completos
        }

        // Obtener el ID de la reserva actual (si estamos editando)
        const reservaId = form.querySelector('input[name="reserva_id"]')?.value;

        // Crear la URL para verificar disponibilidad
        const url = '/reservas/verificar-disponibilidad/';
        const params = new URLSearchParams({
            mesa: mesa,
            fecha: fecha,
            hora: hora
        });

        if (reservaId) {
            params.append('exclude_reserva', reservaId);
        }

        fetch(`${url}?${params}`, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.disponible) {
                // Mesa disponible
                mostrarAlertaValidacion('success', 'Mesa disponible para la fecha y hora seleccionadas.');
                
                // Limpiar errores de campos
                if (mesaSelect) limpiarErrorCampo(mesaSelect);
            } else {
                // Mesa no disponible
                const mensaje = data.motivo || 'La mesa no está disponible para la fecha y hora seleccionadas.';
                mostrarAlertaValidacion('danger', mensaje);
                
                // Marcar error en el campo de mesa
                if (mesaSelect) mostrarErrorCampo(mesaSelect, 'Mesa no disponible');
            }
        })
        .catch(error => {
            console.error('Error al verificar disponibilidad:', error);
            mostrarAlertaValidacion('warning', 'No se pudo verificar la disponibilidad. Verifique manualmente.');
        });
    }

    // Agregar event listeners
    if (mesaSelect) {
        mesaSelect.addEventListener('change', function() {
            setTimeout(validarDisponibilidad, 100);
        });
    }
    
    if (fechaInput) {
        fechaInput.addEventListener('change', function() {
            setTimeout(() => {
                validarFechaHora();
                validarDisponibilidad();
            }, 100);
        });
    }
    
    if (horaInput) {
        horaInput.addEventListener('change', function() {
            setTimeout(() => {
                validarFechaHora();
                validarDisponibilidad();
            }, 100);
        });
    }

    // Validación adicional en el envío del formulario
    form.addEventListener('submit', function(e) {
        // Limpiar alertas de validación previas
        const alertasValidacion = alertContainer.querySelectorAll('.alerta-validacion');
        alertasValidacion.forEach(alerta => alerta.remove());

        // Validar fecha y hora
        if (!validarFechaHora()) {
            e.preventDefault();
            mostrarAlertaValidacion('danger', 'Por favor, corrija los errores de fecha y hora antes de continuar.');
            return false;
        }

        // Validar campos requeridos
        const camposRequeridos = form.querySelectorAll('[required]');
        let hayErrores = false;

        camposRequeridos.forEach(campo => {
            if (!campo.value.trim()) {
                mostrarErrorCampo(campo, 'Este campo es requerido.');
                hayErrores = true;
            } else {
                limpiarErrorCampo(campo);
            }
        });

        if (hayErrores) {
            e.preventDefault();
            mostrarAlertaValidacion('danger', 'Por favor, complete todos los campos requeridos.');
            return false;
        }
    });

    // Validar al cargar si ya hay valores (para formularios de edición)
    setTimeout(() => {
        if (fechaInput?.value && horaInput?.value) {
            validarFechaHora();
        }
        if (mesaSelect?.value && fechaInput?.value && horaInput?.value) {
            validarDisponibilidad();
        }
    }, 100);

    console.log('Validación de reservas inicializada correctamente');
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