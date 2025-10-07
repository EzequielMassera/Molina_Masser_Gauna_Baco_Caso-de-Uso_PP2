// Funcionalidad para mostrar/ocultar campo de búsqueda en administración
document.addEventListener('DOMContentLoaded', function() {
    // Manejar el botón de búsqueda (lupa)
    const searchToggleBtn = document.querySelector('.btn-search-toggle');
    const headerControls = document.getElementById('header-controls');
    const searchInput = headerControls ? headerControls.querySelector('input') : null;

    if (searchToggleBtn && headerControls && searchInput) {
        searchToggleBtn.addEventListener('click', function() {
            // Alternar visibilidad del campo de búsqueda
            if (searchInput.style.display === 'none' || searchInput.style.display === '') {
                searchInput.style.display = 'block';
                searchInput.focus(); // Enfocar automáticamente el campo
                
                // Cambiar icono a X para cerrar
                const icon = this.querySelector('i');
                icon.classList.remove('bi-search');
                icon.classList.add('bi-x');
                this.title = 'Cerrar búsqueda';
            } else {
                searchInput.style.display = 'none';
                searchInput.value = ''; // Limpiar el campo
                
                // Cambiar icono de vuelta a lupa
                const icon = this.querySelector('i');
                icon.classList.remove('bi-x');
                icon.classList.add('bi-search');
                this.title = 'Buscar';
                
                // Disparar evento de búsqueda vacía para mostrar todos los resultados
                searchInput.dispatchEvent(new Event('input'));
            }
        });

        // Cerrar búsqueda con ESC
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                searchToggleBtn.click(); // Simular clic en el botón para cerrar
            }
        });
    }
});