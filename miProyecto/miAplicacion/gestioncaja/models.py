from django.db import models
from django.contrib.auth.models import User
from django.conf import settings


class Caja(models.Model):
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cajas", null=True, blank=True)
    nombre = models.CharField(max_length=100, default="Caja Principal")
    descripcion = models.TextField(blank=True, null=True)
    
    def __str__(self):
        if self.usuario:
            return f" {self.nombre} - {self.usuario.username}"
        return f" {self.nombre} - Sin usuario asignado"


class AperturaCaja(models.Model):
    caja = models.ForeignKey(Caja, on_delete=models.CASCADE, related_name="aperturas")
    fecha_hora_apertura = models.DateTimeField(help_text="Fecha y hora de apertura de la caja.")
    fecha_hora_cierre = models.DateTimeField(null=True, blank=True, help_text="Fecha y hora de cierre de la caja.")
    saldo_inicial = models.DecimalField(max_digits=10, decimal_places=2, help_text="Saldo inicial de la caja.")
    saldo_final = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Saldo final de la caja.")
    observaciones = models.TextField(blank=True, help_text="Observaciones de la caja.")
    abierta = models.BooleanField(default=False)
    
    def __str__(self):
        return f"Apertura {self.id} -  {self.caja.nombre}  ({'Abierta' if self.abierta else 'Cerrada'})"