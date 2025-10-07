/**
 * Script para gestionar la lista de reservas
 * Utiliza el sistema de notificaciones campanita de base.html
 */

// Función para obtener cookies (necesaria para CSRF)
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

// Variables globales
let reservaIdACancelar = null;
let offcanvasEliminarReserva;

// Función para manejar la eliminación de reservas
function handleEliminarReserva(reservaId) {
    // Obtener los datos de la reserva para mostrar en el offcanvas
    const fila = document.querySelector(`tr[data-reserva-id="${reservaId}"]`);
    if (!fila) {
        console.error('No se encontró la fila de la reserva');
        return;
    }
    
    // Extraer datos de la fila
    const cliente = fila.cells[0].textContent.trim();
    const telefono = fila.cells[1].textContent.trim();
    const fecha = fila.cells[2].textContent.trim();
    const hora = fila.cells[3].textContent.trim();
    const mesa = fila.cells[4].textContent.trim();
    const comensales = fila.cells[5].textContent.trim();
    
    // Llenar los datos en el offcanvas
    const datosReservaEliminar = document.getElementById('datosReservaEliminar');
    if (datosReservaEliminar) {
        datosReservaEliminar.innerHTML = `
            <div class="row">
                <div class="col-6"><strong>Cliente:</strong></div>
                <div class="col-6">${cliente}</div>
            </div>
            <div class="row">
                <div class="col-6"><strong>Teléfono:</strong></div>
                <div class="col-6">${telefono}</div>
            </div>
            <div class="row">
                <div class="col-6"><strong>Fecha:</strong></div>
                <div class="col-6">${fecha}</div>
            </div>
            <div class="row">
                <div class="col-6"><strong>Hora:</strong></div>
                <div class="col-6">${hora}</div>
            </div>
            <div class="row">
                <div class="col-6"><strong>Mesa:</strong></div>
                <div class="col-6">${mesa}</div>
            </div>
            <div class="row">
                <div class="col-6"><strong>Comensales:</strong></div>
                <div class="col-6">${comensales}</div>
            </div>
        `;
    }
    
    // Configurar el botón de confirmación
    const btnConfirmarEliminacion = document.getElementById('btnConfirmarEliminacion');
    if (btnConfirmarEliminacion) {
        // Remover event listeners anteriores
        btnConfirmarEliminacion.replaceWith(btnConfirmarEliminacion.cloneNode(true));
        const nuevoBtn = document.getElementById('btnConfirmarEliminacion');
        
        nuevoBtn.addEventListener('click', function() {
            // Realizar la eliminación
            fetch(`/reservas/${reservaId}/eliminar/`, {
                method: 'POST',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRFToken': getCookie('csrftoken')
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Ocultar el offcanvas
                    offcanvasEliminarReserva.hide();
                    
                    // Mostrar notificación de éxito
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('success', data.message || 'Reserva eliminada correctamente');
                    }
                    
                    // Actualizar la tabla usando función simplificada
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
                } else {
                    if (typeof notificationSystem !== 'undefined') {
                        notificationSystem.addNotification('error', data.message || 'Error al eliminar la reserva');
                    }
                }
            })
            .catch(error => {
                console.error('Error al eliminar reserva:', error);
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'Error al eliminar la reserva');
                }
            });
        });
    }
    
    // Mostrar el offcanvas
    offcanvasEliminarReserva.show();
}

document.addEventListener('DOMContentLoaded', function() {
    
    // Inicializar los offcanvas
    const offcanvasReserva = new bootstrap.Offcanvas(document.getElementById('offcanvasReserva'));
    const offcanvasBody = document.getElementById('offcanvasReservaBody');
    
    // Inicializar el offcanvas de detalle
    const offcanvasReservaDetalle = new bootstrap.Offcanvas(document.getElementById('offcanvasReservaDetalle'));
    const offcanvasReservaDetalleBody = document.getElementById('offcanvasReservaDetalleBody');
    
    // Inicializar el offcanvas de eliminación (variables globales)
    offcanvasEliminarReserva = new bootstrap.Offcanvas(document.getElementById('offcanvasEliminarReserva'));
    offcanvasEliminarReservaBody = document.getElementById('offcanvasEliminarReservaBody');
    
    // Inicializar el offcanvas de cancelación
    const offcanvasCancelar = new bootstrap.Offcanvas(document.getElementById('offcanvasCancelarReserva'));
    
    // Evento para el botón de crear reserva
    document.getElementById('btn-crear-reserva')?.addEventListener('click', function() {
        fetch('/reservas/crear/', {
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
            
            offcanvasBody.innerHTML = data.html;
            document.getElementById('offcanvasReservaLabel').textContent = 'Nueva Reserva';
            offcanvasReserva.show();
            
            // Inicializar el formulario después de mostrarlo
            initFormSubmit();
        })
        .catch(error => {
            console.error('Error al cargar formulario de nueva reserva:', error);
            alert('Error de conexión: No se pudo cargar el formulario');
        });
    });
    
    // Evento para clic en filas de la tabla (mostrar detalle)
    document.addEventListener('click', function(e) {
        const row = e.target.closest('.reserva-row');
        
        // Si es un botón eliminar de la tabla
        if (e.target.closest('.btn-eliminar') && !e.target.closest('#offcanvasReservaDetalle')) {
            e.preventDefault();
            e.stopPropagation();
            const button = e.target.closest('.btn-eliminar');
            const reservaId = button.getAttribute('data-id');
            
            // Cargar confirmación de eliminación
            handleEliminarReserva(reservaId);
            return;
        }
        
        if (row && !e.target.closest('button')) {
            const reservaId = row.getAttribute('data-reserva-id');
            
            // Cargar el detalle de la reserva
            fetch(`/reservas/${reservaId}/detalle/`, {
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
                        notificationSystem.addNotification('error', data.error || 'Error al cargar el detalle');
                    } else {
                        alert('Error: ' + (data.error || 'No se pudo cargar el detalle'));
                    }
                    return;
                }
                
                // Cargar el contenido en el offcanvas de detalle
                offcanvasReservaDetalleBody.innerHTML = data.html;
                document.getElementById('offcanvasReservaDetalleLabel').textContent = `Detalle - ${data.reserva_info.cliente}`;
                offcanvasReservaDetalle.show();
                
                // Inicializar eventos para los botones del detalle
                initDetalleEvents();
            })
            .catch(error => {
                console.error('Error al cargar detalle de reserva:', error);
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'No se pudo conectar con el servidor');
                } else {
                    alert('Error de conexión: No se pudo cargar el detalle');
                }
            });
        }
    });
    
    // Evento para los botones de editar (usar delegación de eventos)
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-editar')) {
            const button = e.target.closest('.btn-editar');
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
                    alert('Error: ' + (data.error || 'No se pudo cargar el formulario'));
                    return;
                }
                
                offcanvasBody.innerHTML = data.html;
                document.getElementById('offcanvasReservaLabel').textContent = 'Editar Reserva';
                offcanvasReserva.show();
                
                // Inicializar el formulario después de mostrarlo
                initFormSubmit();
            })
            .catch(error => {
                console.error('Error al cargar formulario de edición:', error);
                if (typeof notificationSystem !== 'undefined') {
                    notificationSystem.addNotification('error', 'No se pudo conectar con el servidor');
                } else {
                    alert('Error de conexión: No se pudo cargar el formulario');
                }
            });
        }
    });
    
    // Evento para los botones de cancelar (usar delegación de eventos)
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-cancelar')) {
            const button = e.target.closest('.btn-cancelar');
            const reservaId = button.getAttribute('data-id');
            
            // Guardar el ID de la reserva para confirmar más tarde
            reservaIdACancelar = reservaId;
            
            // Obtener datos de la reserva desde la fila de la tabla
            const fila = button.closest('tr');
            let datosReserva = '';
            
            if (fila) {
                // Extraer datos de la tabla
                const celdas = fila.querySelectorAll('td');
                if (celdas.length >= 4) {
                    const cliente = celdas[0]?.textContent?.trim() || 'No disponible';
                    const telefono = celdas[1]?.textContent?.trim() || 'No disponible';
                    const fechaHora = celdas[2]?.textContent?.trim() || 'No disponible';
                    const mesa = celdas[3]?.textContent?.trim() || 'No disponible';
                    
                    datosReserva = `
                        <div class="row g-2">
                            <div class="col-4"><strong>Cliente:</strong></div>
                            <div class="col-8">${cliente}</div>
                            <div class="col-4"><strong>Teléfono:</strong></div>
                            <div class="col-8">${telefono}</div>
                            <div class="col-4"><strong>Fecha y hora:</strong></div>
                            <div class="col-8">${fechaHora}</div>
                            <div class="col-4"><strong>Mesa:</strong></div>
                            <div class="col-8">${mesa}</div>
                            <div class="col-4"><strong>Reserva ID:</strong></div>
                            <div class="col-8">#${reservaId}</div>
                        </div>
                    `;
                } else {
                    datosReserva = `
                        <div class="alert alert-info">
                            <strong>Reserva ID:</strong> ${reservaId}<br>
                            <small>Los detalles específicos se confirmarán al procesar la cancelación.</small>
                        </div>
                    `;
                }
            } else {
                datosReserva = `
                    <div class="alert alert-info">
                        <strong>Reserva ID:</strong> ${reservaId}<br>
                        <small>Los detalles específicos se confirmarán al procesar la cancelación.</small>
                    </div>
                `;
            }
            
            // Mostrar datos en el offcanvas
            document.getElementById('datosReservaCancelar').innerHTML = datosReserva;
            
            // Mostrar el offcanvas de cancelación
            offcanvasCancelar.show();
        }
    });
    
    // Evento para confirmar la cancelación
    document.getElementById('btnConfirmarCancelacion')?.addEventListener('click', function() {
        if (!reservaIdACancelar) return;
        
        // Deshabilitar el botón para evitar doble click
        this.disabled = true;
        this.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span>Cancelando...';
        
        // URL CORREGIDA: /<id>/cancelar/ según urls.py
        fetch(`/reservas/${reservaIdACancelar}/cancelar/`, {
            method: 'POST',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': getCookie('csrftoken'),
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'confirmar=true'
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
                    notificationSystem.addNotification('success', data.message || 'Reserva cancelada exitosamente');
                } else {
                    alert('Reserva cancelada exitosamente');
                }
                
                // Cerrar el offcanvas
                offcanvasCancelar.hide();
                
                // Recargar la página para actualizar la lista
                location.reload();
            } else {
                throw new Error(data.error || 'Error desconocido al cancelar la reserva');
            }
        })
        .catch(error => {
            console.error('Error en la petición:', error);
            
            // Restaurar el botón
            this.disabled = false;
            this.innerHTML = '<i class="bi bi-check-circle me-2"></i>Sí, cancelar reserva';
            
            // Mostrar error
            if (typeof notificationSystem !== 'undefined') {
                notificationSystem.addNotification('error', error.message || 'Error al cancelar la reserva');
            } else {
                alert('Error: ' + (error.message || 'No se pudo cancelar la reserva'));
            }
        });
    });
});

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
                    // Cerrar el offcanvas
                    bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasReserva')).hide();
                    
                    // Mostrar el mensaje como toast usando el sistema de notificaciones
                    if (typeof window.notificationSystem !== 'undefined') {
                        window.notificationSystem.showToast({
                            id: `reserva_success_${Date.now()}`,
                            type: 'success',
                            message: data.message || 'Reserva guardada exitosamente',
                            timestamp: new Date().toISOString()
                        }, 8000); // 8 segundos de duración
                    }
                    
                    // Intentar actualizar la fila específica si tenemos los datos
                    if (data.reserva_data && data.reserva_data.id) {
                        const updated = updateReservaRow(data.reserva_data);
                        if (updated) {
                            // CRUCIAL: Actualizar estado de mesas en el salón
                            updateMesaStatesInSalon(data.reserva_data);
                            
                            return; // No recargar si la actualización fue exitosa
                        }
                    }
                    
                    // Actualizar la vista inmediatamente usando AJAX
                    if (data.redirect_url) {
                        window.location.href = data.redirect_url;
                    } else {
                        // Usar función AJAX para actualizar sin timeouts innecesarios
                        if (typeof actualizarTablaReservas === 'function') {
                            actualizarTablaReservas();
                        } else {
                            // Fallback inmediato
                            location.reload();
                        }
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
    return cookieValue;
}

// Función para actualizar una fila específica de la tabla de reservas
function updateReservaRow(reservaData) {
    console.log('Actualizando fila de reserva con datos:', reservaData);
    
    // Buscar la fila que contiene los botones con el ID de la reserva
    const editButton = document.querySelector(`[data-id="${reservaData.id}"].btn-editar`);
    if (!editButton) {
        console.warn('No se encontró botón de editar para reserva ID:', reservaData.id);
        return false;
    }
    
    // Encontrar la fila (tr) que contiene este botón
    const row = editButton.closest('tr');
    if (!row) {
        console.warn('No se encontró fila para la reserva ID:', reservaData.id);
        return false;
    }
    
    // Actualizar las celdas de la fila
    const cells = row.querySelectorAll('td');
    if (cells.length >= 6) {
        cells[0].textContent = reservaData.nombre_cliente; // Cliente
        cells[1].textContent = reservaData.telefono; // Teléfono
        cells[2].textContent = reservaData.fecha_hora_reserva; // Fecha y hora
        cells[3].textContent = reservaData.mesa_numero; // Mesa
        cells[4].textContent = reservaData.cantidad_comensales; // Comensales
        
        // Actualizar el estado con la estructura HTML correcta
        const estadoCell = cells[5];
        
        // Validar que el estado existe y no es null
        const estado = reservaData.estado || null;
        
        // Crear el HTML del badge según el estado
        let estadoHTML = '';
        if (estado === 'cancelada') {
            estadoHTML = '<span class="badge bg-danger">Cancelada</span>';
        } else if (estado === 'completada') {
            estadoHTML = '<span class="badge bg-success">Completada</span>';
        } else if (estado === 'expirada') {
            estadoHTML = '<span class="badge bg-secondary">Expirada</span>';
        } else {
            estadoHTML = '<span class="badge bg-warning text-dark">Pendiente</span>';
        }
        
        // Actualizar el contenido de la celda con el HTML correcto
        estadoCell.innerHTML = estadoHTML;
        console.log('Estado actualizado a:', estado, 'HTML:', estadoHTML);
        
        // Actualizar la columna de requisitos especiales (columna 6)
        if (cells.length >= 7) {
            const requisitosCell = cells[6];
            let requisitosHTML = '';
            
            if (reservaData.es_cumpleanos) {
                requisitosHTML += '<span class="badge bg-primary me-1" title="Cumpleaños"><i class="bi bi-cake"></i></span>';
            }
            if (reservaData.menu_sin_tacc) {
                requisitosHTML += '<span class="badge bg-success me-1" title="Sin TACC"><i class="bi bi-check-circle"></i> TACC</span>';
            }
            if (reservaData.menu_vegetariano) {
                requisitosHTML += '<span class="badge bg-success me-1" title="Vegetariano"><i class="bi bi-flower1"></i></span>';
            }
            if (reservaData.menu_sin_lactosa) {
                requisitosHTML += '<span class="badge bg-success me-1" title="Sin Lactosa"><i class="bi bi-check-circle"></i> Lactosa</span>';
            }
            
            requisitosCell.innerHTML = requisitosHTML;
        }
        
        // Agregar efecto visual para indicar que la fila fue actualizada
        row.style.backgroundColor = '#d4edda'; // Verde claro
        setTimeout(() => {
            row.style.backgroundColor = ''; // Volver al color original
        }, 3000);
        
        console.log('Fila de reserva actualizada exitosamente para ID:', reservaData.id);
        return true;
    } else {
        return false;
    }
}

/**
 * Actualiza inmediatamente los estados de las mesas en el salón
 * Maneja tanto la mesa anterior como la nueva mesa
 */
function updateMesaStatesInSalon(reservaData) {
    // Extraer información relevante
    const nuevaMesaNumero = reservaData.mesa_numero;
    const mesaAnteriorNumero = reservaData.mesa_anterior;
    
    // 1. Actualizar la nueva mesa a reservada
    if (nuevaMesaNumero) {
        const nuevaMesaElement = findMesaByNumero(nuevaMesaNumero);
        if (nuevaMesaElement) {
            // Remover todas las clases de estado
            nuevaMesaElement.classList.remove('bg-success', 'bg-warning', 'bg-danger', 'bg-primary');
            // Agregar estado reservada
            nuevaMesaElement.classList.add('bg-primary');
        }
    }
    
    // 2. Si hay mesa anterior, actualizarla a libre
    if (mesaAnteriorNumero && mesaAnteriorNumero !== nuevaMesaNumero) {
        const mesaAnteriorElement = findMesaByNumero(mesaAnteriorNumero);
        if (mesaAnteriorElement) {
            // Remover todas las clases de estado
            mesaAnteriorElement.classList.remove('bg-success', 'bg-warning', 'bg-danger', 'bg-primary');
            // Agregar estado libre
            mesaAnteriorElement.classList.add('bg-success');
        }
    }
    
    // 3. Como respaldo, actualizar todo el salón inmediatamente
    if (typeof window.actualizarEstadoSalon === 'function') {
        window.actualizarEstadoSalon();
    }
}

/**
 * Busca una mesa por su número en el DOM
 */
function findMesaByNumero(numeroMesa) {
    const mesaCards = document.querySelectorAll('.mesa-card');
    
    for (const mesaCard of mesaCards) {
        const numeroSpan = mesaCard.querySelector('.mesa-numero');
        if (numeroSpan && numeroSpan.textContent.trim() === numeroMesa.toString()) {
            return mesaCard;
        }
    }
    
    return null;
}

/**
 * Inicializa los eventos para los botones dentro del offcanvas de detalle
 */
function initDetalleEvents() {
    // Buscar botones solo dentro del offcanvas de detalle
    const offcanvasDetalle = document.getElementById('offcanvasReservaDetalle');
    
    // Botón Editar desde detalle
    const btnEditarDetalle = offcanvasDetalle.querySelector('.btn-editar');
    if (btnEditarDetalle) {
        btnEditarDetalle.addEventListener('click', function() {
            const reservaId = this.getAttribute('data-id');
            
            // Cerrar el offcanvas de detalle
            bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasReservaDetalle')).hide();
            
            // Abrir el offcanvas de edición
            fetch(`/reservas/${reservaId}/editar/`, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success !== false) {
                    document.getElementById('offcanvasReservaBody').innerHTML = data.html;
                    document.getElementById('offcanvasReservaLabel').textContent = 'Editar Reserva';
                    bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasReserva')).show();
                    initFormSubmit();
                }
            })
            .catch(error => {
                console.error('Error al cargar formulario de edición:', error);
            });
        });
    }
    
    // Botón Cancelar desde detalle
    const btnCancelarDetalle = offcanvasDetalle.querySelector('.btn-cancelar');
    if (btnCancelarDetalle) {
        btnCancelarDetalle.addEventListener('click', function() {
            const reservaId = this.getAttribute('data-id');
            reservaIdACancelar = reservaId;
            
            // Cerrar el offcanvas de detalle
            bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasReservaDetalle')).hide();
            
            // Mostrar datos en el offcanvas de cancelación
            const reservaRow = document.querySelector(`[data-reserva-id="${reservaId}"]`);
            if (reservaRow) {
                const celdas = reservaRow.querySelectorAll('td');
                const cliente = celdas[0]?.textContent?.trim() || 'No disponible';
                const telefono = celdas[1]?.textContent?.trim() || 'No disponible';
                const fechaHora = celdas[2]?.textContent?.trim() || 'No disponible';
                const mesa = celdas[3]?.textContent?.trim() || 'No disponible';
                
                document.getElementById('datosReservaCancelar').innerHTML = `
                    <div class="row g-2">
                        <div class="col-4"><strong>Cliente:</strong></div>
                        <div class="col-8">${cliente}</div>
                        <div class="col-4"><strong>Teléfono:</strong></div>
                        <div class="col-8">${telefono}</div>
                        <div class="col-4"><strong>Fecha y hora:</strong></div>
                        <div class="col-8">${fechaHora}</div>
                        <div class="col-4"><strong>Mesa:</strong></div>
                        <div class="col-8">${mesa}</div>
                    </div>
                `;
            }
            
            // Abrir offcanvas de cancelación
            bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasCancelarReserva')).show();
        });
    }
    
    // Botón Eliminar desde detalle
    const btnEliminarDetalle = offcanvasDetalle.querySelector('.btn-eliminar');
    if (btnEliminarDetalle) {
        btnEliminarDetalle.addEventListener('click', function(e) {
            e.preventDefault();
            const reservaId = this.getAttribute('data-id');
            
            // Cerrar el offcanvas de detalle
            bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasReservaDetalle')).hide();
            
            // Usar la función común para eliminar
            handleEliminarReserva(reservaId);
        });
    }
}