document.addEventListener('DOMContentLoaded', function() {
    const input = document.getElementById('buscar-compra');
    const tbody = document.getElementById('compra-table-body');
    let timeout = null;

    input.addEventListener('input', function() {
        clearTimeout(timeout);
        timeout = setTimeout(function() {
            fetch(`/administracion/compralista/ajax/?buscar=${encodeURIComponent(input.value)}`)
                .then(response => response.text())
                .then(html => {
                    tbody.innerHTML = html;
                });
        }, 300);
    });
});
