/**
 * Sistema simple de notificaciones que reemplaza el sistema de campanita
 * Solo maneja alerts básicos para no romper el código existente
 */

// Mock del sistema de notificaciones para que el código existente no falle
window.notificationSystem = {
    addNotification: function(type, message) {
        // No hacer nada - las notificaciones ya se manejan por Django
        console.log(`[${type.toUpperCase()}] ${message}`);
    },
    showToast: function(options) {
        // No hacer nada - las notificaciones ya se manejan por Django  
        console.log(`[${options.type.toUpperCase()}] ${options.message}`);
    }
};

// También crear la variable global sin window
window.notificationSystem = window.notificationSystem;
const notificationSystem = window.notificationSystem;