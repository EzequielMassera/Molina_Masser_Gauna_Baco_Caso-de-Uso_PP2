// Configuración General - JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Inicializar preview de grilla con valor por defecto
    actualizarPreviewGrilla();
    
    // Escuchar cambios en el select de grilla
    const selectGrilla = document.querySelector('select[name="tamaño_grilla_salon"]');
    if (selectGrilla) {
        selectGrilla.addEventListener('change', actualizarPreviewGrilla);
    }
    
    // Manejar el formulario de guardado
    const form = document.getElementById('form-configuracion-general');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            guardarConfiguracion();
        });
    }
});

function actualizarPreviewGrilla() {
    const selectGrilla = document.querySelector('select[name="tamaño_grilla_salon"]');
    const preview = document.querySelector('.grilla-preview');
    const infoCols = document.getElementById('info-cols');
    const infoFilas = document.getElementById('info-filas');
    const infoTotal = document.getElementById('info-total');
    
    if (!preview) {
        console.error('No se encontró el elemento .grilla-preview');
        return;
    }
    
    // Obtener el valor seleccionado o usar el valor por defecto
    let selectedValue = 'medium'; // valor por defecto
    if (selectGrilla && selectGrilla.value) {
        selectedValue = selectGrilla.value;
    }
    
    console.log('Valor seleccionado:', selectedValue);
    
    // Remover clases anteriores
    preview.className = 'grilla-preview';
    
    let cols, filas, className;
    
    switch(selectedValue) {
        case 'small':
            cols = 8; filas = 5; className = 'grid-small-preview';
            break;
        case 'medium':
            cols = 10; filas = 6; className = 'grid-medium-preview';
            break;
        case 'large':
            cols = 12; filas = 8; className = 'grid-large-preview';
            break;
        case 'xlarge':
            cols = 15; filas = 10; className = 'grid-xlarge-preview';
            break;
        default:
            cols = 10; filas = 6; className = 'grid-medium-preview';
    }
    
    console.log(`Aplicando: ${className}, ${cols}x${filas}`);
    
    // Aplicar nueva clase
    preview.classList.add(className);
    
    // Actualizar información
    if (infoCols) infoCols.textContent = cols;
    if (infoFilas) infoFilas.textContent = filas;
    if (infoTotal) infoTotal.textContent = cols * filas;
    
    // Limpiar y crear celdas
    preview.innerHTML = '';
    for (let i = 0; i < cols * filas; i++) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        preview.appendChild(cell);
    }
    
    console.log(`Preview actualizado: ${cols}x${filas} = ${cols * filas} celdas`);
}

function guardarConfiguracion() {
    const form = document.getElementById('form-configuracion-general');
    const formData = new FormData(form);
    
    // Mostrar indicador de carga
    const btnGuardar = form.querySelector('button[type="submit"]');
    const textoOriginal = btnGuardar.innerHTML;
    btnGuardar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    btnGuardar.disabled = true;
    
    fetch(form.action || window.location.href, {
        method: 'POST',
        body: formData,
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': formData.get('csrfmiddlewaretoken'),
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
            // Mostrar mensaje de éxito
            mostrarMensaje('Configuración guardada exitosamente', 'success');
            
            // Opcional: recargar la página después de un tiempo para aplicar cambios
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            mostrarMensaje(data.message || 'Error al guardar la configuración', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        mostrarMensaje('Error de conexión al guardar', 'error');
    })
    .finally(() => {
        // Restaurar botón
        btnGuardar.innerHTML = textoOriginal;
        btnGuardar.disabled = false;
    });
}

function mostrarMensaje(mensaje, tipo) {
    // Crear elemento de mensaje
    const mensajeDiv = document.createElement('div');
    mensajeDiv.className = `alert alert-${tipo === 'success' ? 'success' : 'danger'} alert-dismissible fade show position-fixed`;
    mensajeDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; max-width: 350px;';
    mensajeDiv.innerHTML = `
        ${mensaje}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(mensajeDiv);
    
    // Auto-remover después de 3 segundos
    setTimeout(() => {
        if (mensajeDiv.parentNode) {
            mensajeDiv.remove();
        }
    }, 3000);
}