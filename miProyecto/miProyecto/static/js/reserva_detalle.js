/**
 * Script para gestionar los detalles de una reserva en el offcanvas
 * Utiliza el sistema de notificaciones campanita de base.html
 */

// Script para gestionar los detalles de una reserva en el offcanvas

document.addEventListener('DOMContentLoaded', function() {
    
    // Evento para el botón de editar reserva (usar delegación de eventos)
    document.addEventListener('click', function(e) {
        
        if (e.target.closest('.btn-editar-reserva')) {
            const button = e.target.closest('.btn-editar-reserva');
            const reservaId = button.getAttribute('data-id');
            
            // URL CORREGIDA: /<id>/editar/ según urls.py
            fetch(`/reservas/${reservaId}/editar/`, {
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
                if (data.success === false) {
                    console.error('Error del servidor:', data.error);
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('error', data.error || 'Error al cargar el formulario');
                    } else {
                        alert('Error: ' + (data.error || 'No se pudo cargar el formulario'));
                    }
                    return;
                }
                
                const offcanvasBody = document.getElementById('offcanvasReservaBody');
                if (offcanvasBody) {
                    offcanvasBody.innerHTML = data.html;
                    document.getElementById('offcanvasReservaLabel').textContent = 'Editar Reserva';
                    
                    // Inicializar el formulario después de mostrarlo
                    initFormSubmit();
                } else {
                    console.error('No se encontró el elemento offcanvasReservaBody');
                }
            })
            .catch(error => {
                console.error('Error al cargar el formulario de edición:', error);
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'No se pudo conectar con el servidor');
                } else {
                    alert('Error de conexión: No se pudo cargar el formulario');
                }
            });
        }
    });

    // Evento para los botones de cancelar reserva (usar delegación de eventos)
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-cancelar-reserva')) {
            console.log('Botón cancelar reserva clickeado');
            const button = e.target.closest('.btn-cancelar-reserva');
            const reservaId = button.getAttribute('data-id');
            
            console.log('ID de reserva para cancelar:', reservaId);
            
            // Buscar el offcanvas de cancelación o crearlo si no existe
            let offcanvasCancelar = document.getElementById('offcanvasCancelarReserva');
            if (!offcanvasCancelar) {
                console.log('Creando offcanvas de cancelación dinámicamente');
                // Crear el offcanvas de cancelación dinámicamente
                const offcanvasHtml = `
                    <div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvasCancelarReserva">
                        <div class="offcanvas-header bg-warning text-dark">
                            <h5 class="offcanvas-title">
                                <i class="bi bi-exclamation-triangle me-2"></i>
                                Cancelar Reserva
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
                        </div>
                        <div class="offcanvas-body">
                            <div class="text-center mb-4">
                                <i class="bi bi-question-circle text-warning" style="font-size: 4rem;"></i>
                            </div>
                            
                            <h6 class="text-center mb-3">¿Está seguro de que desea cancelar esta reserva?</h6>
                            
                            <div class="alert alert-warning">
                                <i class="bi bi-info-circle me-2"></i>
                                <strong>Importante:</strong> Esta acción no se puede deshacer. La mesa quedará disponible para nuevas reservas.
                            </div>
                            
                            <div class="card mb-4">
                                <div class="card-header bg-light">
                                    <h6 class="card-title mb-0">Detalles de la Reserva</h6>
                                </div>
                                <div class="card-body" id="datosReservaCancelar">
                                    <!-- Aquí se mostrarán los datos de la reserva -->
                                </div>
                            </div>
                            
                            <div class="d-grid gap-2">
                                <button type="button" class="btn btn-warning btn-lg" id="btnConfirmarCancelacion">
                                    <i class="bi bi-check-circle me-2"></i>
                                    Sí, cancelar reserva
                                </button>
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="offcanvas">
                                    <i class="bi bi-x-circle me-2"></i>
                                    No, mantener reserva
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                document.body.insertAdjacentHTML('beforeend', offcanvasHtml);
                offcanvasCancelar = document.getElementById('offcanvasCancelarReserva');
            }
            
            // Inicializar Bootstrap offcanvas
            const bsOffcanvasCancelar = new bootstrap.Offcanvas(offcanvasCancelar);
            
            // Obtener datos de la reserva (si estamos en un contexto de detalle)
            let datosReserva = `
                <div class="alert alert-info">
                    <strong>Reserva ID:</strong> ${reservaId}<br>
                    <small>Los detalles específicos se confirmarán al procesar la cancelación.</small>
                </div>
            `;
            
            // Mostrar datos en el offcanvas
            document.getElementById('datosReservaCancelar').innerHTML = datosReserva;
            
            // Configurar el botón de confirmación
            const btnConfirmar = document.getElementById('btnConfirmarCancelacion');
            btnConfirmar.onclick = function() {
                confirmarCancelacionReserva(reservaId, this, bsOffcanvasCancelar);
            };
            
            // Mostrar el offcanvas de cancelación
            bsOffcanvasCancelar.show();
        }
    });

    // Manejar el envío del formulario para iniciar pedido (usar delegación de eventos)
    document.addEventListener('submit', function(e) {
        if (e.target.id === 'form-iniciar-pedido') {
            e.preventDefault();
            
            console.log('Enviando formulario de iniciar pedido');
            
            const submitBtn = e.target.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            
            // Deshabilitar botón y mostrar loading
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Iniciando...';
            
            fetch(e.target.action, {
                method: 'POST',
                body: new FormData(e.target),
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
                if (data.success) {
                    // Mostrar notificación de éxito
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('success', data.message || 'Pedido iniciado exitosamente');
                    } else {
                        alert('Pedido iniciado exitosamente');
                    }
                    
                    // Cerrar el offcanvas
                    const offcanvasElement = document.getElementById('offcanvasReserva');
                    if (offcanvasElement) {
                        bootstrap.Offcanvas.getInstance(offcanvasElement).hide();
                    }
                    
                    // Si hay URL de redirección, usarla; sino actualizar con AJAX
                    if (data.redirect_url) {
                        window.location.href = data.redirect_url;
                    } else {
                        // Cerrar el offcanvas y actualizar la vista con AJAX
                        cerrarOffcanvasReserva('offcanvasReservaDetalle');
                        
                        // Actualizar tabla usando AJAX (simplificado)
                        if (typeof actualizarTablaReservas === 'function') {
                            actualizarTablaReservas();
                        } else {
                            // Fallback inmediato
                            location.reload();
                        }
                        
                        // Actualizar el estado del salón si está disponible
                        if (typeof window.actualizarEstadoSalon === 'function') {
                            window.actualizarEstadoSalon();
                        }
                    }
                } else {
                    // Mostrar error
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('error', data.error || 'Error al iniciar el pedido');
                    } else {
                        alert('Error: ' + (data.error || 'No se pudo iniciar el pedido'));
                    }
                    
                    // Restaurar botón
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            })
            .catch(error => {
                console.error('Error al iniciar pedido:', error);
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'Error de conexión al iniciar el pedido');
                } else {
                    alert('Error de conexión: No se pudo iniciar el pedido');
                }
                
                // Restaurar botón
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            });
        }
    });
});

// Función para confirmar la cancelación de una reserva
function confirmarCancelacionReserva(reservaId, btnConfirmar, offcanvasInstance) {
    if (!reservaId) return;
    
    console.log('Confirmando cancelación de reserva ID:', reservaId);
    
    // Deshabilitar el botón para evitar doble click
    btnConfirmar.disabled = true;
    btnConfirmar.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span>Cancelando...';
    
    // URL CORREGIDA: /<id>/cancelar/ según urls.py
    fetch(`/reservas/${reservaId}/cancelar/`, {
        method: 'POST',
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': getCookie('csrftoken'),
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'confirmar=true'
    })
    .then(response => {
        console.log('Respuesta recibida:', response.status);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log('Datos recibidos:', data);
        
        if (data.success) {
            // Mostrar notificación de éxito
            if (typeof notificationSystem !== 'undefined') {
                notificationSystem.addNotification('success', data.message || 'Reserva cancelada exitosamente');
            } else {
                alert('Reserva cancelada exitosamente');
            }
            
            // Cerrar el offcanvas
            offcanvasInstance.hide();
            
            // Recargar la página para actualizar la vista
            location.reload();
        } else {
            throw new Error(data.error || 'Error desconocido al cancelar la reserva');
        }
    })
    .catch(error => {
        console.error('Error en la petición:', error);
        
        // Restaurar el botón
        btnConfirmar.disabled = false;
        btnConfirmar.innerHTML = '<i class="bi bi-check-circle me-2"></i>Sí, cancelar reserva';
        
        // Mostrar error
        if (typeof notificationSystem !== 'undefined') {
            notificationSystem.addNotification('error', error.message || 'Error al cancelar la reserva');
        } else {
            alert('Error: ' + (error.message || 'No se pudo cancelar la reserva'));
        }
    });
}

// Función para inicializar el envío de formularios
function initFormSubmit() {
    const form = document.querySelector('#offcanvasReservaBody form');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            fetch(this.action, {
                method: 'POST',
                body: new FormData(this),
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
                if (data.success) {
                    // Mostrar notificación de éxito
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('success', data.message || 'Reserva guardada exitosamente');
                    } else {
                        alert('Reserva guardada exitosamente');
                    }
                    
                    // Cerrar el offcanvas
                    bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasReserva')).hide();
                    
                    // Recargar la página para actualizar la lista
                    location.reload();
                } else {
                    // Si hay errores de formulario, mostrar el formulario actualizado
                    if (data.html) {
                        document.getElementById('offcanvasReservaBody').innerHTML = data.html;
                        // Reinicializar el formulario
                        initFormSubmit();
                    } else {
                        // Mostrar error general
                        if (typeof notificationSystem !== 'undefined') {
                            notificationSystem.addNotification('error', data.error || 'Error al guardar la reserva');
                        } else {
                            alert('Error: ' + (data.error || 'No se pudo guardar la reserva'));
                        }
                    }
                }
            })
            .catch(error => {
                console.error('Error al enviar formulario:', error);
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'Error de conexión al guardar la reserva');
                } else {
                    alert('Error de conexión: No se pudo guardar la reserva');
                }
            });
        });
    }
}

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
    console.log('CSRF Token:', cookieValue);
    return cookieValue;
}