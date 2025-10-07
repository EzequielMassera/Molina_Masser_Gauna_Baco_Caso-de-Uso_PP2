/**
 * @file salon_pedidos.js
 * @description Módulo que maneja todas las funcionalidades relacionadas con
 * la gestión de pedidos, comandas y productos en el salón.
 * @author LuzMolinete
 * @version 1.0
 * @requires salon_core.js
 */

const SalonPedidos = (() => {
    // Variables locales del módulo
    let elements;
    
    /**
     * Inicializa el módulo de pedidos
     * Depende de que SalonCore ya esté inicializado
     */
    function init() {
        // Verificamos que SalonCore esté disponible
        if (!window.SalonCore) {
            console.error('SalonCore debe estar inicializado antes que SalonPedidos');
            return;
        }

        // Obtenemos los elementos comunes desde el módulo principal SalonCore
        elements = window.SalonCore.getElements();

        // Añadimos un listener al cuerpo del off-canvas para los botones de acción
        if (elements.offcanvasBody) {
            elements.offcanvasBody.addEventListener('click', handlePedidoActions);
        }
    }

    /**
     * Maneja los clics en los botones de acción del pedido (cerrar/cancelar)
     * @param {Event} event - Evento de clic
     */
    function handlePedidoActions(event) {
        const cerrarBtn = event.target.closest('#btn-cerrar-pedido');
        const cancelarBtn = event.target.closest('#btn-cancelar-pedido');
        const tipoPagoSelect = document.getElementById('tipo-pago-select');

        // Agregar validación cuando cambia el select de tipo de pago
        if (tipoPagoSelect && !tipoPagoSelect._hasChangeListener) {
            tipoPagoSelect.addEventListener('change', function() {
                if (this.value) {
                    this.classList.remove('is-invalid');
                    document.getElementById('tipo-pago-error').style.display = 'none';
                }
            });
            tipoPagoSelect._hasChangeListener = true;
        }

        if (cerrarBtn) {
            const pedidoId = cerrarBtn.dataset.pedidoId;
            console.log(`Acción cerrar pedido ${pedidoId}`);
            finalizarPedido(pedidoId, 'cerrar');
        }

        if (cancelarBtn) {
            const pedidoId = cancelarBtn.dataset.pedidoId;
            console.log(`Acción cancelar pedido ${pedidoId}`);
            finalizarPedido(pedidoId, 'cancelar');
        }
    }

    /**
     * Finaliza o cancela un pedido, enviando la solicitud al servidor
     * @param {string} pedidoId - ID del pedido a finalizar/cancelar
     * @param {string} accion - Acción a realizar ('cerrar' o 'cancelar')
     */
    function finalizarPedido(pedidoId, accion) {
        // Agregamos el prefijo /principal/ a la ruta
        const url = `/principal/ajax/pedidos/${pedidoId}/${accion}/`;
        console.log(`Enviando solicitud a: ${url}`);

        // Confirmación antes de proceder
        if (!confirm(`¿Estás seguro de que deseas ${accion} este pedido?`)) {
            return;
        }

        // Para cerrar pedidos, verificamos que se haya seleccionado un tipo de pago
        let formData = new FormData();
        if (accion === 'cerrar') {
            const tipoPagoSelect = document.getElementById('tipo-pago-select');
            const tipoPagoValue = tipoPagoSelect.value;
            
            // Validar que se haya seleccionado un método de pago
            if (!tipoPagoValue) {
                document.getElementById('tipo-pago-error').style.display = 'block';
                tipoPagoSelect.classList.add('is-invalid');
                return;
            } else {
                document.getElementById('tipo-pago-error').style.display = 'none';
                tipoPagoSelect.classList.remove('is-invalid');
                formData.append('tipo_pago', tipoPagoValue);
            }
        }

        // Enviar petición para finalizar/cancelar el pedido
        fetch(url, {
            method: 'POST',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': window.SalonCore.getCookie('csrftoken')
            },
            body: formData
        })
        .then(response => {
            console.log(`Respuesta recibida: ${response.status} ${response.statusText}`);
            if (!response.ok) {
                // Intentar leer el cuerpo JSON incluso si el estado no es ok
                return response.json().then(errorData => {
                    throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
                }).catch(jsonError => {
                    // Si no se pudo leer como JSON, usar el error de estado
                    throw new Error(`Error ${response.status}: ${response.statusText}`);
                });
            }
            return response.json();
        })
        .then(data => {
            console.log('Respuesta exitosa:', data);
            if (data.success) {
                elements.bsOffcanvas.hide();
                // Usamos la función de SalonCore para refrescar la zona
                window.SalonCore.refreshCurrentZone();
            } else {
                alert(data.message || 'Hubo un error al procesar el pedido.');
            }
        })
        .catch(error => {
            console.error(`Error al ${accion} el pedido:`, error);
            alert(error.message || `Error al ${accion} el pedido.`);
            
            // Si hay una URL de redirección, redirigir después de mostrar el error
            if (error.redirect) {
                window.location.href = error.redirect;
            }
        });
    }

    /**
     * Maneja el éxito al añadir un producto a la comanda
     * Actualiza la UI para mostrar el nuevo producto y el total actualizado
     * @param {HTMLFormElement} form - Formulario de añadir producto
     * @param {Object} data - Datos de respuesta del servidor
     */
    function handleComandaSuccess(form, data) {
        // Resetear el formulario
        form.reset();

        // Actualizar la lista de productos
        const lista = document.getElementById('comanda-lista');
        const sinProductos = document.getElementById('sin-productos');

        // Eliminar mensaje de "sin productos" si existe
        if (sinProductos) {
            sinProductos.remove();
        }

        // Verificar si es una actualización de un producto existente
        const comandaId = data.comanda_id;
        
        if (data.es_actualizacion) {
            // Actualizar el elemento existente
            const itemExistente = document.querySelector(`[data-comanda-id="${comandaId}"]`);
            if (itemExistente) {
                const cantidad = itemExistente.querySelector('.item-cantidad');
                const precio = itemExistente.querySelector('.item-precio');
                
                // Usamos directamente los datos enviados desde el servidor
                cantidad.textContent = data.cantidad + 'x';
                precio.textContent = '$' + data.subtotal;
                
                console.log('Producto actualizado:', {
                    cantidad: data.cantidad,
                    subtotal: data.subtotal,
                    precio_unitario: data.precio_unitario
                });
            }
        } else {
            // Añadir el nuevo producto a la lista
            lista.insertAdjacentHTML('beforeend', data.comanda_html);
        }

        // Actualizar el total del pedido
        document.getElementById('pedido-total').textContent = `$${data.total}`;
        
        // También actualizar el subtotal en la UI
        const subtotalElement = document.querySelector('.resumen-totales div:first-child span:last-child');
        if (subtotalElement) {
            subtotalElement.textContent = `$${data.total}`;
        }
    }

    // API pública del módulo
    return {
        init,                 // Inicializar el módulo
        handleComandaSuccess  // Manejar éxito al añadir producto a comanda
    };
})();

// Auto-inicializar cuando el DOM esté listo y SalonCore ya exista
document.addEventListener('DOMContentLoaded', function() {
    // Esperamos un momento para asegurarnos de que SalonCore esté cargado
    setTimeout(() => {
        if (window.SalonCore) {
            window.SalonPedidos = SalonPedidos;
            SalonPedidos.init();
        } else {
            console.error('Error: SalonCore no está disponible para SalonPedidos');
        }
    }, 100);
});