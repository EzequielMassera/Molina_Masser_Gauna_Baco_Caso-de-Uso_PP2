document.addEventListener('DOMContentLoaded', function() {
    const input = document.getElementById('buscar-proveedor');
    const tbody = document.getElementById('proveedor-table-body');
    let timeout = null;

    input.addEventListener('input', function() {
        clearTimeout(timeout);
        timeout = setTimeout(function() {
            fetch(`/administracion/proveedorlista/ajax/?buscar=${encodeURIComponent(input.value)}`)
                .then(response => response.text())
                .then(html => {
                    tbody.innerHTML = html;
                });
        }, 300);
    });
});
