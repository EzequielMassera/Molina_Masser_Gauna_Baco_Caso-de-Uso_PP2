/**
 * Este archivo JS es necesario porque:
 * 1. Necesitamos respuesta inmediata al cambiar la cantidad sin recargar la página
 * 2. El contador de incremento/decremento requiere manipulación DOM directa
 * 3. No se puede lograr esta interactividad solo con Django Templates
 */

document.addEventListener('DOMContentLoaded', function() {
    // Elementos DOM
    const decrementarBtn = document.getElementById('decrementar');
    const incrementarBtn = document.getElementById('incrementar');
    const cantidadInput = document.getElementById('cantidad');
    const comandaForm = document.getElementById('comanda-add-item-form');
    
    // Control de cantidad para el formulario de agregar producto
    if (decrementarBtn && incrementarBtn && cantidadInput) {
        // Handler para decrementar cantidad
        decrementarBtn.addEventListener('click', function(e) {
            e.preventDefault();
            let valor = parseInt(cantidadInput.value);
            if (valor > 1) {
                valor--;
                cantidadInput.value = valor;
            }
        });
        
        // Handler para incrementar cantidad
        incrementarBtn.addEventListener('click', function(e) {
            e.preventDefault();
            let valor = parseInt(cantidadInput.value);
            valor++;
            cantidadInput.value = valor;
        });
    }

    // Manejo del envío del formulario
    if (comandaForm) {
        comandaForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Crear un objeto FormData con el formulario
            const formData = new FormData(comandaForm);
            
            // Enviar la petición AJAX para agregar el ítem
            fetch(comandaForm.action, {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Error ${response.status}: ${response.statusText}`);
                }
                return response.json();
            })
            .then(data => {
                console.log('Respuesta del servidor:', data);
                if (data.success) {
                    // Si existe la función para manejar el éxito, la llamamos
                    if (window.SalonPedidos && window.SalonPedidos.handleComandaSuccess) {
                        window.SalonPedidos.handleComandaSuccess(comandaForm, data);
                    } else {
                        console.log('Producto agregado exitosamente');
                        
                        // Obtenemos la lista de comandas
                        const comandaLista = document.getElementById('comanda-lista');
                        const sinProductos = document.getElementById('sin-productos');
                        
                        // Si había un mensaje de "sin productos", lo eliminamos
                        if (sinProductos) {
                            sinProductos.remove();
                        }
                        
                        // Verificamos si es una actualización de un producto existente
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
                            // Añadir el nuevo elemento al final de la lista
                            comandaLista.insertAdjacentHTML('beforeend', data.comanda_html);
                        }
                        
                        // Actualizar el total del pedido
                        document.getElementById('pedido-total').textContent = '$' + data.total;
                        
                        // Resetear el formulario
                        comandaForm.reset();
                        // Reiniciar el valor de cantidad a 1
                        cantidadInput.value = "1";
                    }
                }
            })
            .catch(error => {
                console.error('Error al agregar producto:', error);
                alert('Error al agregar el producto. Por favor, intenta nuevamente.');
            });
        });
    }
});
