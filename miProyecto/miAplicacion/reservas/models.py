from django.db import models
from django.utils import timezone
from datetime import timedelta
from miAplicacion.principal.models import Mesa

class Reserva(models.Model):
    ESTADO_CHOICES = [
        ('cancelada', 'Cancelada'),
        ('completada', 'Completada'),
        ('expirada', 'Expirada'),
    ]
    
    mesa = models.ForeignKey(Mesa, on_delete=models.CASCADE, related_name='reservas')
    nombre_cliente = models.CharField(max_length=50)
    telefono_cliente = models.CharField(max_length=20, default="")
    fecha_hora_creacion = models.DateTimeField(default=timezone.now)
    fecha_hora_reserva = models.DateTimeField(default=timezone.now)
    fecha_hora = models.DateTimeField(auto_now_add=True)
    cantidad_de_comensales = models.IntegerField(default=1)
    comentarios = models.TextField(blank=True, null=True)
    estado = models.CharField(
        max_length=20, 
        choices=ESTADO_CHOICES, 
        null=True, 
        blank=True, 
        help_text="Estado de la reserva: sin estado (en espera), cancelada o completada."
    )
    
    # Opciones especiales para la reserva
    es_cumpleanos = models.BooleanField(default=False, help_text="Indica si la reserva es para un cumpleaños.")
    menu_sin_tacc = models.BooleanField(default=False, help_text="Indica si se requiere menú sin TACC.")
    menu_vegetariano = models.BooleanField(default=False, help_text="Indica si se requiere menú vegetariano.")
    menu_sin_lactosa = models.BooleanField(default=False, help_text="Indica si se requiere menú sin lactosa.")
    
    class Meta:
        ordering = ['fecha_hora_reserva']
        verbose_name = "Reserva"
        verbose_name_plural = "Reservas"
    
    def __str__(self):
        # Asegurarse de mostrar la hora local, no UTC
        hora_local = self.fecha_hora_reserva
        return f"Reserva: {self.nombre_cliente} - Mesa: {self.mesa.numero} - {hora_local.strftime('%d/%m/%Y %H:%M')}"
    
    def is_expired(self):
        """
        Verifica si la reserva debe expirar según la configuración de horas de expiración.
        Solo aplica para reservas sin estado (None) o en estado pendiente.
        """
        # Solo verificar expiración si la reserva no tiene estado o está pendiente
        if self.estado in ['cancelada', 'completada', 'expirada']:
            return False
        
        # Obtener configuración de horas de expiración
        from miAplicacion.configuracion.models import ConfiguracionReservas
        config = ConfiguracionReservas.obtener_configuracion()
        
        # Calcular el tiempo de expiración según la configuración
        tiempo_expiracion = self.fecha_hora_reserva + timedelta(hours=config.horas_expiracion_reserva)
        ahora = timezone.now()
        
        return ahora > tiempo_expiracion
    
    @classmethod
    def update_expired_reservations(cls):
        """
        Actualiza automáticamente las reservas expiradas.
        Retorna el número de reservas actualizadas.
        """
        reservas_expiradas = 0
        
        # Buscar reservas que pueden expirar (sin estado, cancelada, completada o expirada)
        reservas_pendientes = cls.objects.exclude(estado__in=['cancelada', 'completada', 'expirada'])
        
        for reserva in reservas_pendientes:
            if reserva.is_expired():
                reserva.estado = 'expirada'
                reserva.save()
                reservas_expiradas += 1
        
        return reservas_expiradas
