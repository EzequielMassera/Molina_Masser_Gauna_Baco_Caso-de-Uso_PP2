from django.contrib import admin

from miAplicacion.models import Zona, Mesa, Reserva, Pedido, Categoria, Carta, Comanda_Parcial, Proveedores, Compra_proveedores, Caja

admin.site.register(Zona)
admin.site.register(Mesa)
admin.site.register(Reserva)
admin.site.register(Pedido)
admin.site.register(Categoria)
admin.site.register(Carta)
admin.site.register(Comanda_Parcial)
admin.site.register(Proveedores)
admin.site.register(Compra_proveedores)
admin.site.register(Caja)