from django.db import models
from django.contrib.auth.models import User
from miAplicacion.administracion.models import Carta
from miAplicacion.gestioncaja.models import AperturaCaja

class Zona(models.Model):
    nombre = models.CharField(max_length=100)

    def __str__(self):
        return self.nombre

    def save(self, *args, **kwargs):
        self.nombre = self.nombre.capitalize()
        super(Zona, self).save(*args, **kwargs)

class Mesa(models.Model):
    ESTADO_CHOICES = [
        ('libre', 'Libre'),
        ('ocupada', 'Ocupada'),
        ('pagada', 'Pagada'),
        ('reservada', 'Reservada'),
    ]

    zona = models.ForeignKey(Zona, on_delete=models.CASCADE, related_name='mesas')
    numero = models.IntegerField(unique=True, help_text="Número único de la mesa.")
    nombre = models.CharField(max_length=100, blank=True, null=True, help_text="Nombre opcional para la mesa (ej: 'Ventanal').")
    capacidad = models.IntegerField(null=True, blank=True, help_text="Cantidad máxima de comensales.")
    posicion_x = models.IntegerField(help_text="Coordenada X en la grilla.")
    posicion_y = models.IntegerField(help_text="Coordenada Y en la grilla.")
    estado = models.CharField(max_length=10, choices=ESTADO_CHOICES, default='libre')

    class Meta:
        unique_together = ('zona', 'posicion_x', 'posicion_y')
        ordering = ['numero']

    def __str__(self):
        return f"Mesa N° {self.numero} ({self.zona.nombre})"

    def save(self, *args, **kwargs):
        if self.nombre:
            self.nombre = self.nombre.capitalize()
        super(Mesa, self).save(*args, **kwargs)

class TipoDePago(models.Model):
    nombre = models.CharField(max_length=30, unique=True, help_text="El tipo de pago.")
    descripcion = models.TextField(blank=True, null=True)
    activo = models.BooleanField(default=True)

    def __str__(self):
        return self.nombre

class Pedido(models.Model):
    empleado = models.ForeignKey(User, on_delete=models.PROTECT, null=True, blank=True, help_text="Empleado que tomó el pedido.")
    mesa = models.ForeignKey(Mesa, on_delete=models.CASCADE)
    comensales = models.IntegerField(default=1, help_text="Número de personas en la mesa.")
    fecha_hora_inicio = models.DateTimeField(auto_now_add=True)
    fecha_hora_fin = models.DateTimeField(null=True, blank=True)
    tipo_de_pago = models.ForeignKey(TipoDePago, on_delete=models.PROTECT, related_name='pedidos', null=True, blank=True)
    finalizado = models.BooleanField(default=False)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="El total de la compra.")
    apertura = models.ForeignKey(AperturaCaja, on_delete=models.CASCADE, related_name='pedidos', null=True, blank=True)

class Comanda_Parcial(models.Model):
    cantidad=models.IntegerField(help_text="La cantidad de productos.")
    subtotal=models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="El subtotal de la compra.")
    pedido=models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name='comandas')
    carta=models.ForeignKey(Carta, on_delete=models.CASCADE)
    estado=models.CharField(max_length=30, default='pendiente', help_text="El estado de la comanda parcial.")