/**
 * Script para la actualización automática del estado del salón
 */

document.addEventListener('DOMContentLoaded', function() {
    // Configuración del intervalo de actualización (en milisegundos)
    const UPDATE_INTERVAL = 15000; // 15 segundos (más frecuente para reservas canceladas)
    
    // Función para actualizar el estado del salón
    function actualizarEstadoSalon() {
        // Verificar si hay un panel activo actualmente
        if (document.querySelector('.offcanvas.show')) {
            // Si hay un panel abierto, no actualizamos para no interrumpir al usuario
            return;
        }
        
        // Verificar mesas reservadas primero (para detectar cancelaciones)
        verificarMesasReservadas();
        
        // Obtener el ID de la zona actualmente activa
        const zonaActivaLink = document.querySelector('#zonas-nav .nav-link.active');
        if (!zonaActivaLink) return;
        
        const zonaId = zonaActivaLink.dataset.zonaId;
        if (!zonaId) return;
        
        // Recuperar solo las clases de las mesas actuales para comparar después
        const mesasActuales = {};
        document.querySelectorAll('.mesa-card').forEach(mesa => {
            const mesaId = mesa.dataset.mesaId;
            if (mesaId) {
                // Guardar las clases CSS relevantes para estado
                mesasActuales[mesaId] = {
                    classes: ['bg-success', 'bg-warning', 'bg-danger', 'bg-primary'].filter(cls => mesa.classList.contains(cls)),
                    posX: mesa.style.gridColumn,
                    posY: mesa.style.gridRow
                };
            }
        });
        
        // Cargar la zona actualizada sin mostrar efectos de carga
        fetch(`/principal/ajax/cargar_zona/${zonaId}/`)
            .then(response => response.ok ? response.text() : Promise.reject(response.status))
            .then(html => {
                // Crear un elemento temporal para parsear el HTML
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = html;
                
                // Comparar cada mesa nueva con la actual
                const mesasNuevas = tempDiv.querySelectorAll('.mesa-card');
                let cambios = false;
                
                mesasNuevas.forEach(mesaNueva => {
                    const mesaId = mesaNueva.dataset.mesaId;
                    if (mesaId && mesasActuales[mesaId]) {
                        // Obtener clases de estado de la mesa nueva
                        const clasesNuevas = ['bg-success', 'bg-warning', 'bg-danger', 'bg-primary'].filter(cls => mesaNueva.classList.contains(cls));
                        
                        // Verificar si hay diferencia en las clases
                        if (mesasActuales[mesaId].classes.join(',') !== clasesNuevas.join(',')) {
                            // El estado ha cambiado, actualizar la mesa en el DOM
                            const mesaActual = document.querySelector(`.mesa-card[data-mesa-id="${mesaId}"]`);
                            if (mesaActual) {
                                // Remover todas las clases de estado
                                ['bg-success', 'bg-warning', 'bg-danger', 'bg-primary'].forEach(cls => {
                                    mesaActual.classList.remove(cls);
                                });
                                // Añadir las nuevas clases
                                clasesNuevas.forEach(cls => {
                                    mesaActual.classList.add(cls);
                                });
                                cambios = true;
                            }
                        }
                    }
                });
                
                // Si hubo cambios, actualizar eventos de las mesas
                if (cambios && window.attachMesaClickEvents) {
                    window.attachMesaClickEvents();
                }
                
                // Verificar mesas reservadas sin reservas asociadas - prevención adicional
                verificarMesasReservadas();
            })
            .catch(error => {
                console.error('Error al actualizar el estado del salón:', error);
                // No mostrar alerta para no molestar al usuario con errores silenciosos
            });
    }
    
    // Función para verificar mesas en estado reservadas pero sin reservas asociadas
    function verificarMesasReservadas() {
        // Buscar todas las mesas reservadas en la página
        document.querySelectorAll('.mesa-card.bg-primary').forEach(mesaCard => {
            const mesaId = mesaCard.getAttribute('data-mesa-id');
            if (!mesaId) return;
            
            // Verificar si esta mesa realmente tiene una reserva activa
            fetch(`/principal/ajax/actualizar_estado_mesa/${mesaId}/`, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success && data.estado_actual !== 'reservada' && data.estado_anterior === 'reservada') {
                    // La mesa estaba marcada como reservada pero no debería estarlo
                    
                    // Actualizar la vista inmediatamente
                    mesaCard.classList.remove('bg-primary');
                    
                    // Añadir la clase correspondiente según el nuevo estado
                    if (data.estado_actual === 'libre') {
                        mesaCard.classList.add('bg-success');
                        // Intentar actualizar el texto si existe el elemento
                        const smallElement = mesaCard.querySelector('small');
                        if (smallElement) {
                            smallElement.textContent = 'Cap: None';
                        }
                    } else if (data.estado_actual === 'ocupada') {
                        mesaCard.classList.add('bg-warning');
                    } else if (data.estado_actual === 'pagada') {
                        mesaCard.classList.add('bg-danger');
                    }
                    
                    // Mostrar notificación al usuario
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification(
                            'info',
                            `Mesa ${mesaCard.querySelector('h5').textContent} ya no está reservada`
                        );
                    }
                }
            })
            .catch(error => {
                console.error(`Error al verificar estado de mesa ${mesaId}:`, error);
            });
        });
    }
    
    // Exponer la función para uso global
    window.actualizarEstadoSalon = actualizarEstadoSalon;
    
    // Configurar el intervalo de actualización automática
    setInterval(actualizarEstadoSalon, UPDATE_INTERVAL);
    
    // Verificar mesas reservadas inmediatamente después de cargar la página
    setTimeout(verificarMesasReservadas, 2000);
    
    // Hacer global la función de click de mesas para que pueda ser usada por este módulo
    if (typeof attachMesaClickEvents === 'function') {
        window.attachMesaClickEvents = attachMesaClickEvents;
    }
});