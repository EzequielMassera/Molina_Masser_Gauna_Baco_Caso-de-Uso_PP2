/**
 * Script para la gestión de reservas y su integración con mesas
 * Utiliza el sistema de notificaciones campanita de base.html
 */

// Gestión de reservas en el salón

document.addEventListener('DOMContentLoaded', function() {
    
    // Inicializar el offcanvas para mostrar detalles de reserva
    let offcanvasReserva = document.getElementById('offcanvasReserva');
    
    if (!offcanvasReserva) {
        // Crear el offcanvas para detalles de reserva si no existe
        const offcanvasHtml = `
            <div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvasReserva">
                <div class="offcanvas-header">
                    <h5 class="offcanvas-title" id="offcanvasReservaLabel">Detalles de Reserva</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
                </div>
                <div class="offcanvas-body" id="offcanvasReservaBody">
                    <!-- El contenido se cargará dinámicamente aquí -->
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', offcanvasHtml);
        offcanvasReserva = document.getElementById('offcanvasReserva');
    }
    
    // Inicializar el offcanvas con Bootstrap
    const offcanvasReservaInstance = new bootstrap.Offcanvas(offcanvasReserva);
    
    // Función para manejar el clic en mesas reservadas
    function handleMesaReservadaClick(event) {
        // Solo procesar mesas reservadas
        const mesaCard = event.currentTarget;
        if (!mesaCard.classList.contains('bg-primary')) {
            return; // No es una mesa reservada
        }
        
        // Prevenir comportamiento predeterminado solo si está en modo normal (no edición)
        const salonContainer = document.getElementById('salon-container');
        if (!salonContainer || !salonContainer.classList.contains('edit-mode-active')) {
            event.preventDefault();
            event.stopPropagation();
            
            const mesaId = mesaCard.getAttribute('data-mesa-id');
            
            // Manejar clic en mesa
            
            // Cargar los detalles de la reserva mediante AJAX
            fetch(`/reservas/mesa/${mesaId}/detalle/`, {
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
                // Verificar si la respuesta indica que se ha actualizado el estado de la mesa
                if (data.status === 'updated') {
                    console.log('Estado de mesa actualizado automáticamente');
                    
                    // Actualizar la clase de la mesa en el DOM
                    if (data.new_class) {
                        // Remover clases de estado anteriores
                        mesaCard.classList.remove('bg-success', 'bg-warning', 'bg-danger', 'bg-primary');
                        // Añadir la nueva clase
                        mesaCard.classList.add(data.new_class);
                    }
                    
                    // Mostrar notificación informativa
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('info', data.message || 'Estado de mesa actualizado automáticamente');
                    }
                    
                    return; // No mostrar el offcanvas porque ya no hay reserva
                }
                
                // Proceder normalmente si la reserva existe
                if (data.html) {
                    // Obtener el número de la mesa desde el atributo del elemento
                    const mesaNumero = mesaCard.querySelector('.mesa-numero')?.textContent || mesaId;
                    
                    // Mostrar el contenido en el offcanvas
                    document.getElementById('offcanvasReservaBody').innerHTML = data.html;
                    document.getElementById('offcanvasReservaLabel').textContent = `Reserva - Mesa ${mesaNumero}`;
                    
                    // Mostrar el offcanvas
                    offcanvasReservaInstance.show();
                    
                    // Inicializar el formulario si existe
                    initFormSubmit();
                    
                } else if (data.error) {
                    console.error('Error del servidor:', data.error);
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('error', data.error);
                    } else {
                        alert('Error: ' + data.error);
                    }
                } else {
                    console.log('No hay reserva activa para esta mesa');
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('info', 'No hay reserva activa para esta mesa');
                    } else {
                        alert('No hay reserva activa para esta mesa');
                    }
                }
            })
            .catch(error => {
                console.error('Error al cargar los detalles de la reserva:', error);
                
                // En caso de error, intentamos recuperar automáticamente el estado de la mesa
                if (typeof actualizarEstadoSalon === 'function') {
                    console.log('Intentando actualizar automáticamente el estado del salón...');
                    actualizarEstadoSalon();
                }
                
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'Error al cargar los detalles de la reserva. Reintentando actualización automática...');
                } else {
                    alert('Error al cargar los detalles de la reserva');
                }
            });
        }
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
                            notificationSystem.addNotification('success', data.message || 'Operación realizada exitosamente');
                        } else {
                            alert('Operación realizada exitosamente');
                        }
                        
                        // Cerrar el offcanvas
                        offcanvasReservaInstance.hide();
                        
                        // Actualizar el estado del salón
                        if (typeof actualizarEstadoSalon === 'function') {
                            setTimeout(actualizarEstadoSalon, 500);
                        } else {
                            // Recargar la página como fallback
                            location.reload();
                        }
                    } else {
                        // Si hay errores de formulario, mostrar el formulario actualizado
                        if (data.html) {
                            document.getElementById('offcanvasReservaBody').innerHTML = data.html;
                            // Reinicializar el formulario
                            initFormSubmit();
                        } else {
                            // Mostrar error general
                            if (typeof notificationSystem !== 'undefined') {
                                notificationSystem.addNotification('error', data.error || 'Error al procesar la solicitud');
                            } else {
                                alert('Error: ' + (data.error || 'No se pudo procesar la solicitud'));
                            }
                        }
                    }
                })
                .catch(error => {
                    console.error('Error al enviar formulario:', error);
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('error', 'Error de conexión al procesar la solicitud');
                    } else {
                        alert('Error de conexión: No se pudo procesar la solicitud');
                    }
                });
            });
        }
    }
    
    // Agregar evento de clic a todas las mesas
    function attachMesaClickEvents() {
        const mesaCards = document.querySelectorAll('.mesa-card');
                // Asignar eventos de clic a mesas
        
        mesaCards.forEach(mesaCard => {
            // Remover el evento primero para evitar duplicados
            mesaCard.removeEventListener('click', handleMesaReservadaClick);
            // Añadir el evento de clic
            mesaCard.addEventListener('click', handleMesaReservadaClick);
        });
    }
    
    // Inicializar eventos
    attachMesaClickEvents();
    
    // Hacer global la función para que pueda ser usada por otros módulos
    window.attachMesaClickEvents = attachMesaClickEvents;
    
    // Observar cambios en el contenedor de mesas para actualizar eventos
    // cuando cambian las mesas o zonas
    const salonGridContainer = document.getElementById('salon-grid-container');
    if (salonGridContainer) {
        const observer = new MutationObserver(function(mutations) {
            let shouldUpdateEvents = false;
            
            mutations.forEach(function(mutation) {
                if (mutation.type === 'childList') {
                    shouldUpdateEvents = true;
                }
            });
            
            if (shouldUpdateEvents) {
                console.log('Cambios detectados en el salón, actualizando eventos de clic');
                setTimeout(attachMesaClickEvents, 100);
            }
        });
        
        observer.observe(salonGridContainer, {
            childList: true,
            subtree: true
        });
    }
    
    // Exponer la función initFormSubmit para uso global
    window.initFormSubmit = initFormSubmit;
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