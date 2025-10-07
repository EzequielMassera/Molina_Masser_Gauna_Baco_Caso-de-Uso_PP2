/**
 * Este archivo JS es necesario porque:
 * 1. Necesitamos vincular el campo de búsqueda de texto con el campo oculto de ID
 * 2. Implementamos una búsqueda por datalist de HTML5 que requiere JS para la selección
 */

document.addEventListener('DOMContentLoaded', function() {
    // Función para inicializar el buscador de productos
    function initProductSearchField() {
        const searchField = document.querySelector('.producto-busqueda');
        const hiddenField = document.querySelector('input[name="carta"]');
        const textoProducto = document.querySelector('.texto-producto');
        const debugField = document.getElementById('debug-carta-id');
        const debugInfo = document.getElementById('debug-info');

        if (!searchField || !hiddenField) {
            console.log('No se encontraron los campos necesarios');
            if (debugInfo) debugInfo.textContent = 'Error: No se encontraron los campos necesarios';
            return;
        }

        console.log('Inicializando buscador de productos...');
        if (debugInfo) debugInfo.textContent = 'Inicializando buscador de productos...';
        
        // Inicializar mapa de productos para búsqueda rápida
        const productosMapa = {};
        const datalistOptions = document.getElementById('lista-productos').options;
        
        console.log('Total opciones en datalist:', datalistOptions.length);
        if (debugInfo) debugInfo.textContent += ` Total opciones: ${datalistOptions.length}`;
        
        // Establecer un valor inicial al hiddenField para evitar problemas
        if (!hiddenField.value && datalistOptions.length > 0) {
            const firstOption = datalistOptions[0];
            if (firstOption && firstOption.getAttribute('data-id')) {
                // No establecer valor por defecto, solo asegurarnos de que existe
            }
        }
        
        for (let i = 0; i < datalistOptions.length; i++) {
            const option = datalistOptions[i];
            const nombre = option.value;
            const id = option.getAttribute('data-id');
            
            // Depurar cada opción
            console.log('Opción:', i, 'Valor:', nombre, 'ID:', id);
            
            if (nombre && id) {
                productosMapa[nombre.toLowerCase()] = {
                    id: id,
                    nombre: nombre
                };
            }
        }
        
        console.log('Mapa de productos creado:', Object.keys(productosMapa).length, 'productos');
        
        // Función para actualizar la selección basada en el texto actual
        function actualizarSeleccion(texto) {
            console.log('Buscando producto:', texto);
            if (debugInfo) debugInfo.textContent = `Buscando: ${texto}`;
            
            // Si no hay texto, no hacemos nada
            if (!texto || texto.trim() === '') {
                hiddenField.value = '';
                if (debugField) debugField.value = '';
                if (debugInfo) debugInfo.textContent += ' | Sin texto válido';
                return false;
            }
            
            // Convertir texto a minúsculas para comparación
            const textoLowerCase = texto.toLowerCase().trim();
            
            // Buscar coincidencia por nombre exacto (no sensible a mayúsculas/minúsculas)
            let idEncontrado = null;
            let nombreExacto = null;
            
            for (let i = 0; i < datalistOptions.length; i++) {
                const option = datalistOptions[i];
                const optionValue = option.value;
                
                // Comprobar si hay coincidencia
                if (optionValue && optionValue.toLowerCase().trim() === textoLowerCase) {
                    idEncontrado = option.getAttribute('data-id');
                    nombreExacto = optionValue;
                    console.log(`Coincidencia exacta encontrada: "${optionValue}" (ID: ${idEncontrado})`);
                    if (debugInfo) debugInfo.textContent += ` | Coincidencia encontrada: ID=${idEncontrado}`;
                    break;
                }
            }
            
            // Si encontramos coincidencia
            if (idEncontrado) {
                console.log('Estableciendo ID:', idEncontrado);
                hiddenField.value = idEncontrado;
                if (debugField) debugField.value = idEncontrado;
                
                // Actualizar también el valor del campo de búsqueda para asegurar formato exacto
                searchField.value = nombreExacto;
                
                return true;
            }
            
            // Si no se encuentra, intentar con el mapa de productos
            const productoExacto = productosMapa[textoLowerCase];
            
            console.log('Resultado de búsqueda en mapa:', productoExacto);
            if (debugInfo) debugInfo.textContent += ' | Búsqueda en mapa: ' + (productoExacto ? 'Encontrado' : 'No encontrado');
            
            if (productoExacto) {
                // Coincidencia exacta encontrada
                console.log('Actualizando ID a:', productoExacto.id);
                hiddenField.value = productoExacto.id;
                if (debugField) debugField.value = productoExacto.id;
                
                // Actualizar el texto del producto seleccionado
                if (textoProducto) {
                    textoProducto.textContent = productoExacto.nombre;
                }
                
                // Eliminar errores visuales si había alguno
                searchField.classList.remove('is-invalid');
                
                // Actualizar el campo de búsqueda para asegurar formato correcto
                searchField.value = productoExacto.nombre;
                
                return true;
            } else {
                // Si no hay opción seleccionada, buscar por texto parcial
                const textoMinusculas = texto.toLowerCase().trim();
                // Buscar la primera coincidencia parcial
                for (let i = 0; i < datalistOptions.length; i++) {
                    const option = datalistOptions[i];
                    const optionValue = option.value;
                    if (optionValue && optionValue.toLowerCase().includes(textoMinusculas)) {
                        const id = option.getAttribute('data-id');
                        if (id) {
                            console.log('Encontrado por coincidencia parcial:', optionValue, 'ID:', id);
                            if (debugInfo) debugInfo.textContent += ' | Coincidencia parcial: ' + optionValue;
                            hiddenField.value = id;
                            if (debugField) debugField.value = id;
                            searchField.value = optionValue;
                            if (textoProducto) {
                                textoProducto.textContent = optionValue;
                            }
                            return true;
                        }
                    }
                }
                
                // Si no se encontró ninguna coincidencia
                console.log('No se encontró el producto, limpiando ID');
                hiddenField.value = '';
                if (debugField) debugField.value = '';
                
                // Mostrar mensaje indicativo en el texto del producto
                if (textoProducto) {
                    textoProducto.textContent = "Selecciona un producto de la lista";
                }
                
                return false;
            }
        }
        
        // Manejar cambios en el campo de búsqueda
        searchField.addEventListener('input', function(e) {
            console.log('Evento input detectado:', this.value);
            actualizarSeleccion(this.value);
        });
        
        // Manejar el evento change
        searchField.addEventListener('change', function(e) {
            console.log('Evento change detectado:', this.value);
            actualizarSeleccion(this.value);
        });
        
        // También verificar al perder el foco
        searchField.addEventListener('blur', function(e) {
            console.log('Evento blur detectado:', this.value);
            // Pequeña espera para asegurar que cualquier selección de lista se complete
            setTimeout(() => {
                actualizarSeleccion(this.value);
            }, 100);
        });

        // Manejar el envío del formulario
        const form = document.getElementById('comanda-add-item-form');
        if (form) {
            form.addEventListener('submit', function(e) {
                console.log('Formulario enviado, valor del campo oculto:', hiddenField.value);
                if (debugInfo) debugInfo.textContent = `Enviando formulario... ID=${hiddenField.value || 'vacío'}`;
                
                // Intentar actualizar el ID una última vez antes de enviar
                actualizarSeleccion(searchField.value);
                
                // Validar que se haya seleccionado un producto
                if (!hiddenField.value) {
                    console.log('Error: No se ha seleccionado un producto');
                    e.preventDefault();
                    searchField.classList.add('is-invalid');
                    if (textoProducto) {
                        textoProducto.textContent = "Debes seleccionar un producto de la lista";
                    }
                    if (debugInfo) debugInfo.textContent = "ERROR: No se ha seleccionado un producto válido";
                    
                    // Último intento: buscar producto por nombre exacto en todas las opciones
                    const textoBusqueda = searchField.value.trim();
                    if (textoBusqueda) {
                        // Último intento de buscar por nombre exacto
                        for (let i = 0; i < datalistOptions.length; i++) {
                            const option = datalistOptions[i];
                            if (option.value === textoBusqueda || 
                                option.value.toLowerCase() === textoBusqueda.toLowerCase()) {
                                const id = option.getAttribute('data-id');
                                if (id) {
                                    hiddenField.value = id;
                                    if (debugField) debugField.value = id;
                                    if (debugInfo) debugInfo.textContent = `Último intento exitoso: ID=${id}`;
                                    console.log('Último intento exitoso, ID:', id);
                                    
                                    // Crear un campo oculto extra y anexarlo al formulario como respaldo
                                    const backupField = document.createElement('input');
                                    backupField.type = 'hidden';
                                    backupField.name = 'producto_id_backup';
                                    backupField.value = id;
                                    form.appendChild(backupField);
                                    
                                    // Continuar con el envío
                                    return true;
                                }
                            }
                        }
                    }
                    
                    return false;
                }
                
                console.log('Formulario válido, enviando...');
                return true;
            });
        }
    }

    // Inicializar el buscador cuando se abre el offcanvas
    document.addEventListener('shown.bs.offcanvas', function(event) {
        // Solo inicializar si el offcanvas contiene el formulario de pedido
        if (event.target.contains(document.getElementById('comanda-add-item-form'))) {
            initProductSearchField();
        }
    });

    // Inicializar de inmediato si el formulario ya está visible
    const comandaForm = document.getElementById('comanda-add-item-form');
    if (comandaForm && comandaForm.offsetParent !== null) {
        initProductSearchField();
    }
});