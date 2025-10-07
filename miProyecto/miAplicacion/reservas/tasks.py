"""
Tasks optimizadas para gestión automática de estados de mesas y reservas
Incluye funciones para sincronización automática y corrección de estados
"""

from django.utils import timezone
from datetime import timedelta
from .models import Reserva
from miAplicacion.principal.models import Mesa, Pedido
from miAplicacion.configuracion.models import ConfiguracionReservas
import logging

# Configurar logging
logger = logging.getLogger(__name__)


class ReservaTaskService:
    """Servicio para tareas automatizadas de reservas"""
    
    @staticmethod
    def verificar_reserva_proxima(reserva):
        """
        Determina si una reserva está próxima a comenzar según la configuración
        
        Args:
            reserva (Reserva): La reserva a verificar
            
        Returns:
            bool: True si la reserva está próxima, False en caso contrario
        """
        try:
            config = ConfiguracionReservas.obtener_configuracion()
            horas_anticipacion = config.horas_anticipacion
            
            tiempo_restante = reserva.fecha_hora_reserva - timezone.now()
            es_proxima = tiempo_restante.total_seconds() <= horas_anticipacion * 3600
            
            logger.debug(f"Reserva {reserva.id}: tiempo restante {tiempo_restante}, es_proxima: {es_proxima}")
            return es_proxima
            
        except Exception as e:
            logger.error(f"Error al verificar reserva próxima {reserva.id}: {str(e)}")
            return False

    @staticmethod
    def actualizar_estado_mesas_reservadas():
        """
        Función principal para actualizar el estado de las mesas con reservas próximas.
        También corrige mesas que están marcadas como reservadas pero no tienen reservas activas.
        
        Se debe ejecutar periódicamente a través de un cronjob o tarea programada.
        
        Returns:
            dict: Estadísticas de la operación
        """
        logger.info("Iniciando actualización de estados de mesas reservadas")
        
        try:
            # Obtener la configuración de reservas
            config = ConfiguracionReservas.obtener_configuracion()
            horas_anticipacion = config.horas_anticipacion
            
            # Encontrar todas las reservas que están dentro de las próximas horas configuradas
            limite_tiempo = timezone.now() + timedelta(hours=horas_anticipacion)
            
            # PASO 1: Actualizar mesas que deberían estar reservadas
            reservas_proximas = Reserva.objects.filter(
                fecha_hora_reserva__lte=limite_tiempo,
                fecha_hora_reserva__gte=timezone.now(),
                mesa__estado='libre',
                estado__isnull=True  # CRÍTICO: Solo reservas activas (no canceladas)
            )
            
            logger.info(f"Encontradas {reservas_proximas.count()} reservas próximas con mesas libres")
            
            # Actualizar el estado de las mesas a reservadas
            contador_reservadas = 0
            for reserva in reservas_proximas:
                # Verificar si la reserva está próxima
                if ReservaTaskService.verificar_reserva_proxima(reserva):
                    mesa = reserva.mesa
                    # Verificar que la mesa no tenga un pedido activo
                    tiene_pedido = Pedido.objects.filter(
                        mesa=mesa,
                        finalizado=False
                    ).exists()
                    
                    if not tiene_pedido:
                        estado_anterior = mesa.estado
                        mesa.estado = 'reservada'
                        mesa.save()
                        contador_reservadas += 1
                        logger.info(f"Mesa {mesa.numero} actualizada: {estado_anterior} → reservada (Reserva #{reserva.id})")
            
            # PASO 2: Corregir mesas marcadas erróneamente como reservadas
            mesas_reservadas = Mesa.objects.filter(estado='reservada')
            logger.info(f"Verificando {mesas_reservadas.count()} mesas marcadas como reservadas")
            
            contador_corregidas = 0
            for mesa in mesas_reservadas:
                # Verificar si realmente tiene una reserva próxima ACTIVA (no cancelada)
                tiene_reserva_proxima = Reserva.objects.filter(
                    mesa=mesa,
                    fecha_hora_reserva__gt=timezone.now(),
                    estado__isnull=True  # CRÍTICO: Solo reservas activas (no canceladas)
                ).exists()
                
                if not tiene_reserva_proxima:
                    # No tiene reservas activas, pero está marcada como reservada
                    # Verificar si tiene un pedido activo
                    tiene_pedido = Pedido.objects.filter(
                        mesa=mesa,
                        finalizado=False
                    ).exists()
                    
                    estado_anterior = mesa.estado
                    if tiene_pedido:
                        # Si tiene pedido, marcar como ocupada
                        mesa.estado = 'ocupada'
                        logger.info(f"Mesa {mesa.numero} corregida: {estado_anterior} → ocupada (tiene pedido activo)")
                    else:
                        # Si no tiene pedido ni reserva activa, marcar como libre
                        mesa.estado = 'libre'
                        logger.info(f"Mesa {mesa.numero} corregida: {estado_anterior} → libre (sin reservas ni pedidos)")
                    
                    mesa.save()
                    contador_corregidas += 1
            
            resultado = {
                'mesas_reservadas': contador_reservadas,
                'mesas_corregidas': contador_corregidas,
                'timestamp': timezone.now(),
                'success': True
            }
            
            logger.info(f"Actualización completada: {contador_reservadas} mesas reservadas, {contador_corregidas} mesas corregidas")
            return resultado
            
        except Exception as e:
            logger.error(f"Error en actualización de estados de mesas: {str(e)}")
            return {
                'mesas_reservadas': 0,
                'mesas_corregidas': 0,
                'timestamp': timezone.now(),
                'success': False,
                'error': str(e)
            }

    @staticmethod
    def corregir_mesa_despues_cancelacion(mesa_id):
        """
        Función específica para corregir el estado de una mesa después de cancelar una reserva.
        Se ejecuta inmediatamente cuando se cancela una reserva.
        
        Args:
            mesa_id (int): ID de la mesa a corregir
            
        Returns:
            bool: True si se realizó algún cambio, False en caso contrario
        """
        try:
            mesa = Mesa.objects.get(id=mesa_id)
            estado_anterior = mesa.estado
            
            logger.info(f"Corrigiendo estado de mesa {mesa.numero} (ID: {mesa_id}) después de cancelación")
            
            # Verificar si tiene reservas activas (no canceladas) próximas
            reservas_activas = Reserva.objects.filter(
                mesa=mesa,
                fecha_hora_reserva__gt=timezone.now(),
                estado__isnull=True  # Solo reservas activas (no canceladas)
            )
            
            tiene_reservas_activas = reservas_activas.exists()
            
            # Verificar si tiene pedidos activos
            pedidos_activos = Pedido.objects.filter(
                mesa=mesa,
                finalizado=False
            )
            
            tiene_pedidos_activos = pedidos_activos.exists()
            
            # Log de información de diagnóstico
            logger.debug(f"Mesa {mesa.numero}: Estado actual={estado_anterior}, "
                        f"Reservas activas={reservas_activas.count()}, "
                        f"Pedidos activos={pedidos_activos.count()}")
            
            # Determinar el estado correcto
            if tiene_pedidos_activos:
                nuevo_estado = 'ocupada'
                razon = "tiene pedidos activos"
            elif tiene_reservas_activas:
                # Verificar si alguna reserva activa está próxima
                tiene_reserva_proxima = any(
                    ReservaTaskService.verificar_reserva_proxima(reserva) 
                    for reserva in reservas_activas
                )
                if tiene_reserva_proxima:
                    nuevo_estado = 'reservada'
                    razon = "tiene reservas próximas activas"
                else:
                    nuevo_estado = 'libre'
                    razon = "reservas activas no están próximas"
            else:
                nuevo_estado = 'libre'
                razon = "no tiene reservas ni pedidos activos"
            
            # Actualizar solo si es necesario
            if mesa.estado != nuevo_estado:
                mesa.estado = nuevo_estado
                mesa.save()
                logger.info(f"Mesa {mesa.numero}: {estado_anterior} → {nuevo_estado} ({razon})")
                return True
            else:
                logger.debug(f"Mesa {mesa.numero}: Estado {estado_anterior} ya es correcto ({razon})")
                return False
            
        except Mesa.DoesNotExist:
            logger.error(f"Error: Mesa con ID {mesa_id} no existe")
            return False
        except Exception as e:
            logger.error(f"Error al corregir mesa {mesa_id}: {str(e)}")
            return False

    @staticmethod
    def limpiar_reservas_vencidas():
        """
        Función para limpiar/archivar reservas muy antiguas que ya no son relevantes.
        Se puede ejecutar periódicamente para mantener la base de datos limpia.
        
        Returns:
            dict: Estadísticas de la operación
        """
        try:
            # Obtener reservas de más de 30 días atrás que no están completadas
            fecha_limite = timezone.now() - timedelta(days=30)
            
            reservas_vencidas = Reserva.objects.filter(
                fecha_hora_reserva__lt=fecha_limite,
                estado__isnull=True  # Reservas que nunca se completaron ni se cancelaron
            )
            
            count_vencidas = reservas_vencidas.count()
            
            if count_vencidas > 0:
                # Marcar como canceladas en lugar de eliminar (para mantener historial)
                reservas_vencidas.update(estado='cancelada')
                logger.info(f"Marcadas {count_vencidas} reservas vencidas como canceladas")
            
            return {
                'reservas_marcadas_canceladas': count_vencidas,
                'timestamp': timezone.now(),
                'success': True
            }
            
        except Exception as e:
            logger.error(f"Error en limpieza de reservas vencidas: {str(e)}")
            return {
                'reservas_marcadas_canceladas': 0,
                'timestamp': timezone.now(),
                'success': False,
                'error': str(e)
            }


# Funciones de compatibilidad (mantener la API existente)
def verificar_reserva_proxima(reserva):
    """Función de compatibilidad"""
    return ReservaTaskService.verificar_reserva_proxima(reserva)

def actualizar_estado_mesas_reservadas():
    """Función de compatibilidad"""
    return ReservaTaskService.actualizar_estado_mesas_reservadas()

def corregir_mesa_despues_cancelacion(mesa_id):
    """Función de compatibilidad"""
    return ReservaTaskService.corregir_mesa_despues_cancelacion(mesa_id)