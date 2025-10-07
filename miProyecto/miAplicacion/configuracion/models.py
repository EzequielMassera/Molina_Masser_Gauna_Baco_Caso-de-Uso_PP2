from django.db import models

class ConfiguracionReservas(models.Model):
    """Modelo para almacenar la configuración de las reservas."""
    horas_anticipacion = models.PositiveIntegerField(
        default=5,
        help_text="Horas de anticipación para marcar una mesa como reservada."
    )
    
    horas_minimas_entre_reservas = models.PositiveIntegerField(
        default=2,
        help_text="Horas mínimas que deben transcurrir entre reservas en la misma mesa."
    )
    
    horas_expiracion_reserva = models.PositiveIntegerField(
        default=5,
        help_text="Horas después de la hora de reserva para marcar la reserva como expirada."
    )
    
    class Meta:
        verbose_name = "Configuración de Reservas"
        verbose_name_plural = "Configuraciones de Reservas"
    
    def __str__(self):
        return f"Configuración de Reservas"
    
    @classmethod
    def obtener_configuracion(cls):
        """
        Obtiene la configuración actual o crea una por defecto.
        
        Returns:
            ConfiguracionReservas: Instancia de configuración de reservas.
        """
        config, created = cls.objects.get_or_create(id=1)
        return config


class ConfiguracionGeneral(models.Model):
    """Modelo para almacenar la configuración general del sistema."""
    
    OPCIONES_GRILLA = [
        ('grid-small', 'Pequeña (8×5 - 40 mesas)'),
        ('grid-medium', 'Mediana (10×6 - 60 mesas)'),
        ('grid-large', 'Grande (12×8 - 96 mesas)'),
        ('grid-xlarge', 'Extra Grande (15×10 - 150 mesas)'),
    ]
    
    tamaño_grilla_salon = models.CharField(
        max_length=20,
        choices=OPCIONES_GRILLA,
        default='grid-medium',
        help_text="Tamaño de la grilla para el salón principal."
    )
    
    nombre_restaurante = models.CharField(
        max_length=100,
        default='Baco Restaurant',
        help_text="Nombre del restaurante."
    )
    
    telefono_contacto = models.CharField(
        max_length=20,
        blank=True,
        help_text="Teléfono de contacto del restaurante."
    )
    
    email_contacto = models.EmailField(
        blank=True,
        help_text="Email de contacto del restaurante."
    )
    
    direccion = models.TextField(
        blank=True,
        help_text="Dirección del restaurante."
    )
    
    class Meta:
        verbose_name = "Configuración General"
        verbose_name_plural = "Configuraciones Generales"
    
    def __str__(self):
        return f"Configuración General - {self.nombre_restaurante}"
    
    @classmethod
    def obtener_configuracion(cls):
        """
        Obtiene la configuración actual o crea una por defecto.
        
        Returns:
            ConfiguracionGeneral: Instancia de configuración general.
        """
        config, created = cls.objects.get_or_create(id=1)
        return config
    
    def get_grilla_info(self):
        """Retorna información sobre la grilla seleccionada."""
        grilla_info = {
            'grid-small': {'columnas': 8, 'filas': 5, 'total': 40},
            'grid-medium': {'columnas': 10, 'filas': 6, 'total': 60},
            'grid-large': {'columnas': 12, 'filas': 8, 'total': 96},
            'grid-xlarge': {'columnas': 15, 'filas': 10, 'total': 150},
        }
        return grilla_info.get(self.tamaño_grilla_salon, grilla_info['grid-medium'])