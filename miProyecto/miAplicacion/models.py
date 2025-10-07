# Importar modelos de submódulos para que Django los detecte
from .administracion.models import Categoria, Carta, Proveedores, Compra_proveedores
from .principal.models import Mesa, Pedido, Comanda_Parcial, Zona
from .reservas.models import Reserva
from .gestioncaja.models import Caja
