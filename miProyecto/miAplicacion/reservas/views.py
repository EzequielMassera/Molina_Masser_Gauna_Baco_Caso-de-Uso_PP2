"""
Views optimizadas para el módulo de reservas
Siguiendo las mejores prácticas de Django MVT
"""

from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.template.loader import render_to_string
from django.utils import timezone
from django.db.models import Q, Case, When, Value, IntegerField
from django.contrib import messages
from django.contrib.auth.models import User
from django.views.decorators.http import require_http_methods, require_POST
from django.views.decorators.csrf import csrf_exempt
from django.urls import reverse
import datetime

from .models import Reserva
from .forms import ReservaForm, ReservaSearchForm, ReservaCancelForm
from miAplicacion.principal.models import Mesa, Pedido
from .tasks import corregir_mesa_despues_cancelacion


class ReservaService:
    """Servicio para manejar la lógica de negocio de reservas"""
    
    @staticmethod
    def verificar_reserva_proxima(reserva):
        """Determina si la reserva está próxima a comenzar según la configuración"""
        from miAplicacion.configuracion.models import ConfiguracionReservas
        
        config = ConfiguracionReservas.obtener_configuracion()
        horas_anticipacion = config.horas_anticipacion
        
        tiempo_restante = reserva.fecha_hora_reserva - timezone.now()
        return tiempo_restante.total_seconds() <= horas_anticipacion * 3600

    @staticmethod
    def verificar_disponibilidad_mesa(mesa, fecha_hora_reserva, reserva_excluir=None):
        """Verifica la disponibilidad de una mesa para una fecha y hora específica"""
        from miAplicacion.configuracion.models import ConfiguracionReservas
        
        config = ConfiguracionReservas.obtener_configuracion()
        horas_minimas_entre_reservas = config.horas_minimas_entre_reservas
        
        resultado = {
            'disponible': True,
            'conflicto_exacto': None,
            'otras_reservas_dia': [],
            'mensaje_error': '',
            'mensaje_advertencia': ''
        }
        
        # Filtro base para reservas activas (no canceladas)
        base_query = Reserva.objects.filter(estado__isnull=True)
        
        # Verificar conflicto en la misma hora exacta
        query_conflicto = base_query.filter(
            mesa=mesa,
            fecha_hora_reserva__year=fecha_hora_reserva.year,
            fecha_hora_reserva__month=fecha_hora_reserva.month,
            fecha_hora_reserva__day=fecha_hora_reserva.day,
            fecha_hora_reserva__hour=fecha_hora_reserva.hour
        )
        
        if reserva_excluir:
            query_conflicto = query_conflicto.exclude(pk=reserva_excluir.pk)
        
        if query_conflicto.exists():
            resultado['disponible'] = False
            resultado['conflicto_exacto'] = query_conflicto.first()
            resultado['mensaje_error'] = f'Esta mesa ya está reservada para el {fecha_hora_reserva.strftime("%d/%m/%Y")} a las {fecha_hora_reserva.strftime("%H:%M")} por {resultado["conflicto_exacto"].nombre_cliente}.'
            return resultado
        
        # Verificar margen mínimo entre reservas
        inicio_ventana = fecha_hora_reserva - datetime.timedelta(hours=horas_minimas_entre_reservas)
        fin_ventana = fecha_hora_reserva + datetime.timedelta(hours=horas_minimas_entre_reservas)
        
        reservas_en_ventana = base_query.filter(
            mesa=mesa,
            fecha_hora_reserva__range=[inicio_ventana, fin_ventana]
        )
        
        if reserva_excluir:
            reservas_en_ventana = reservas_en_ventana.exclude(pk=reserva_excluir.pk)
        
        if reservas_en_ventana.exists():
            reserva_cercana = reservas_en_ventana.first()
            diferencia_horas = abs((reserva_cercana.fecha_hora_reserva - fecha_hora_reserva).total_seconds() / 3600)
            
            resultado['disponible'] = False
            resultado['mensaje_error'] = f'No se puede crear la reserva. Debe haber al menos {horas_minimas_entre_reservas} horas de diferencia entre reservas de la misma mesa. Hay una reserva de {reserva_cercana.nombre_cliente} el {reserva_cercana.fecha_hora_reserva.strftime("%d/%m/%Y a las %H:%M")} (diferencia: {diferencia_horas:.1f} horas).'
            return resultado
        
        return resultado

    @staticmethod
    def procesar_nombre_cliente(nombre):
        """Capitaliza el nombre del cliente"""
        if nombre:
            return nombre.capitalize()
        return nombre

    @staticmethod
    def obtener_reservas_ordenadas():
        """Obtiene las reservas ordenadas por prioridad de estado"""
        return Reserva.objects.annotate(
            estado_order=Case(
                When(estado__isnull=True, then=Value(1)),  # Pendientes (sin estado)
                When(estado='completada', then=Value(2)),   # Completadas
                When(estado='cancelada', then=Value(3)),    # Canceladas
                default=Value(4),
                output_field=IntegerField(),
            )
        ).order_by('estado_order', '-fecha_hora_reserva')


# === VISTAS PRINCIPALES ===

def reserva_lista(request):
    """Vista para listar todas las reservas con opciones de búsqueda y filtrado"""
    
    # Actualizar reservas expiradas automáticamente
    Reserva.update_expired_reservations()
    
    form_search = ReservaSearchForm(request.GET)
    
    # Obtener reservas ordenadas
    reservas = ReservaService.obtener_reservas_ordenadas()
    
    # Calcular estadísticas por estado
    estadisticas = {
        'pendientes': reservas.filter(estado__isnull=True).count(),
        'completadas': reservas.filter(estado='completada').count(),
        'canceladas': reservas.filter(estado='cancelada').count(),
        'expiradas': reservas.filter(estado='expirada').count(),
    }
    
    # Aplicar filtros de búsqueda
    if form_search.is_valid():
        search = form_search.cleaned_data.get('search')
        fecha = form_search.cleaned_data.get('fecha')
        estado = form_search.cleaned_data.get('estado')
        
        if search:
            reservas = reservas.filter(
                Q(nombre_cliente__icontains=search) | 
                Q(telefono_cliente__icontains=search)
            )
        
        if fecha:
            reservas = reservas.filter(fecha_hora_reserva__date=fecha)
            
        if estado:
            if estado == 'activa':
                reservas = reservas.filter(estado__isnull=True)
            else:
                reservas = reservas.filter(estado=estado)
    
    context = {
        'reservas': reservas,
        'form_search': form_search,
        'estadisticas': estadisticas,
    }
    
    return render(request, 'reservas/reserva_lista.html', context)


def reserva_buscar_ajax(request):
    """Vista AJAX para búsqueda en tiempo real de reservas"""
    if request.method != 'GET':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
    
    try:
        # Actualizar reservas expiradas antes de hacer la búsqueda
        Reserva.update_expired_reservations()
        
        form_search = ReservaSearchForm(request.GET)
        
        # Obtener todas las reservas para estadísticas
        todas_reservas = ReservaService.obtener_reservas_ordenadas()
        
        # Calcular estadísticas por estado
        estadisticas = {
            'pendientes': todas_reservas.filter(estado__isnull=True).count(),
            'completadas': todas_reservas.filter(estado='completada').count(),
            'canceladas': todas_reservas.filter(estado='cancelada').count(),
            'expiradas': todas_reservas.filter(estado='expirada').count(),
        }
        
        # Obtener reservas para la tabla (pueden estar filtradas)
        reservas = todas_reservas
        
        # Aplicar filtros de búsqueda
        if form_search.is_valid():
            search = form_search.cleaned_data.get('search')
            fecha = form_search.cleaned_data.get('fecha')
            estado = form_search.cleaned_data.get('estado')
            
            if search:
                reservas = reservas.filter(
                    Q(nombre_cliente__icontains=search) | 
                    Q(telefono_cliente__icontains=search)
                )
            
            if fecha:
                reservas = reservas.filter(fecha_hora_reserva__date=fecha)
                
            if estado:
                if estado == 'activa':
                    reservas = reservas.filter(estado__isnull=True)
                else:
                    reservas = reservas.filter(estado=estado)
        
        # Renderizar solo la tabla de resultados
        context = {'reservas': reservas}
        html = render_to_string('reservas/_reserva_tabla.html', context, request)
        
        return JsonResponse({
            'success': True,
            'html': html,
            'count': reservas.count(),
            'estadisticas': estadisticas
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


def reserva_crear(request):
    """Vista para crear una nueva reserva"""
    if request.method == 'POST':
        form = ReservaForm(request.POST)
        
        if form.is_valid():
            # Validar disponibilidad de mesa
            fecha_reserva = form.cleaned_data['fecha_reserva']
            hora_reserva = form.cleaned_data['hora_reserva']
            mesa = form.cleaned_data['mesa']
            fecha_hora_reserva = datetime.datetime.combine(fecha_reserva, hora_reserva)
            
            disponibilidad = ReservaService.verificar_disponibilidad_mesa(mesa, fecha_hora_reserva)
            
            if not disponibilidad['disponible']:
                form.add_error('mesa', disponibilidad['mensaje_error'])
            else:
                # Crear la reserva
                reserva = form.save(commit=False)
                reserva.fecha_hora_reserva = fecha_hora_reserva
                reserva.nombre_cliente = ReservaService.procesar_nombre_cliente(reserva.nombre_cliente)
                reserva.save()
                
                # No usar messages.success() para evitar que aparezca en el offcanvas
                # El mensaje se enviará via JSON para mostrar como toast
                
                if request.headers.get('x-requested-with') == 'XMLHttpRequest':
                    return JsonResponse({
                        'success': True,
                        'message': f'Reserva para {reserva.nombre_cliente} creada correctamente.',
                        'redirect_url': reverse('reserva_lista')
                    })
                return redirect('reserva_lista')
    else:
        form = ReservaForm()
    
    context = {'form': form}
    
    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        html = render_to_string('reservas/reserva_form_offcanvas.html', context, request)
        return JsonResponse({'html': html})
    
    return render(request, 'reservas/reserva_form.html', context)


def reserva_editar(request, reserva_id):
    """Vista para editar una reserva existente"""
    reserva = get_object_or_404(Reserva, pk=reserva_id)
    
    if request.method == 'POST':
        form = ReservaForm(request.POST, instance=reserva)
        
        if form.is_valid():
            # Validar disponibilidad de mesa
            fecha_reserva = form.cleaned_data['fecha_reserva']
            hora_reserva = form.cleaned_data['hora_reserva']
            mesa = form.cleaned_data['mesa']
            fecha_hora_reserva = datetime.datetime.combine(fecha_reserva, hora_reserva)
            
            disponibilidad = ReservaService.verificar_disponibilidad_mesa(mesa, fecha_hora_reserva, reserva)
            
            if not disponibilidad['disponible']:
                form.add_error('mesa', disponibilidad['mensaje_error'])
            else:
                # IMPORTANTE: Capturar la mesa anterior antes de guardar los cambios
                mesa_anterior = reserva.mesa
                mesa_anterior_numero = mesa_anterior.numero
                
                # Actualizar la reserva
                reserva = form.save(commit=False)
                reserva.fecha_hora_reserva = fecha_hora_reserva
                reserva.nombre_cliente = ReservaService.procesar_nombre_cliente(reserva.nombre_cliente)
                reserva.save()
                
                # CRÍTICO: Actualizar el estado de ambas mesas después de guardar la reserva
                from miAplicacion.reservas.tasks import corregir_mesa_despues_cancelacion
                
                # 1. Corregir la mesa anterior (si cambió)
                if mesa_anterior.id != reserva.mesa.id:
                    corregir_mesa_despues_cancelacion(mesa_anterior.id)
                    mesa_anterior.refresh_from_db()
                
                # 2. Establecer la nueva mesa como reservada
                nueva_mesa = reserva.mesa
                nueva_mesa.estado = 'reservada'
                nueva_mesa.save()
                nueva_mesa.refresh_from_db()
                
                # No usar messages.success() para evitar que aparezca en el offcanvas
                # El mensaje se enviará via JSON para mostrar como toast
                
                if request.headers.get('x-requested-with') == 'XMLHttpRequest':
                    return JsonResponse({
                        'success': True,
                        'message': f'Reserva de {reserva.nombre_cliente} actualizada correctamente.',
                        'redirect_url': reverse('reserva_lista'),
                        'reserva_data': {
                            'id': reserva.id,
                            'nombre_cliente': reserva.nombre_cliente,
                            'telefono': reserva.telefono_cliente,
                            'fecha_hora_reserva': reserva.fecha_hora_reserva.strftime('%d/%m/%Y %H:%M'),
                            'mesa_numero': reserva.mesa.numero,
                            'mesa_nombre': reserva.mesa.nombre,
                            'mesa_anterior': mesa_anterior_numero,  # ← NUEVO: Mesa anterior para actualizar colores
                            'cantidad_comensales': reserva.cantidad_de_comensales,
                            'estado': reserva.estado,
                            'comentarios': reserva.comentarios or '',
                            # Requisitos especiales
                            'es_cumpleanos': reserva.es_cumpleanos,
                            'menu_sin_tacc': reserva.menu_sin_tacc,
                            'menu_vegetariano': reserva.menu_vegetariano,
                            'menu_sin_lactosa': reserva.menu_sin_lactosa,
                        }
                    })
                return redirect('reserva_lista')
    else:
        # Preparar valores iniciales para el formulario
        initial_data = {
            'fecha_reserva': reserva.fecha_hora_reserva.date(),
            'hora_reserva': reserva.fecha_hora_reserva.time(),
        }
        form = ReservaForm(instance=reserva, initial=initial_data)
    
    context = {'form': form, 'reserva': reserva}
    
    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        html = render_to_string('reservas/reserva_form_offcanvas.html', context, request)
        return JsonResponse({'html': html})
    
    return render(request, 'reservas/reserva_form.html', context)


@require_POST
def reserva_cancelar(request, reserva_id):
    """Vista para cancelar una reserva existente"""
    reserva = get_object_or_404(Reserva, pk=reserva_id)
    
    try:
        # Guardar información para el retorno
        mesa_nombre = reserva.mesa.nombre
        cliente_nombre = reserva.nombre_cliente
        estado_mesa_anterior = reserva.mesa.estado
        
        # Cambiar estado a cancelada
        reserva.estado = 'cancelada'
        reserva.save()
        
        # Corregir inmediatamente el estado de la mesa
        mesa_corregida = corregir_mesa_despues_cancelacion(reserva.mesa.id)
        
        # Recargar la mesa para obtener el estado actualizado
        reserva.mesa.refresh_from_db()
        estado_mesa_actual = reserva.mesa.estado
        
        mensaje_exito = f'Reserva de {cliente_nombre} cancelada correctamente.'
        # No usar messages.success() para evitar que aparezca en el offcanvas
        # El mensaje se enviará via JSON para mostrar como toast
        
        if request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({
                'success': True, 
                'message': mensaje_exito,
                'reserva_info': {
                    'id': reserva.id,
                    'cliente': cliente_nombre,
                    'mesa_nombre': mesa_nombre,
                    'mesa_id': reserva.mesa.id
                },
                'mesa_info': {
                    'mesa_liberada': estado_mesa_actual == 'libre',
                    'estado_anterior': estado_mesa_anterior,
                    'estado_actual': estado_mesa_actual,
                    'cambio_estado': estado_mesa_anterior != estado_mesa_actual
                },
                'action': 'cancelar'
            })
        return redirect('reserva_lista')
        
    except Exception as e:
        error_msg = f'Error al cancelar la reserva: {str(e)}'
        messages.error(request, error_msg)
        
        if request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({
                'success': False, 
                'error': error_msg
            }, status=500)
        return redirect('reserva_lista')


def reserva_eliminar(request, reserva_id):
    """Vista para eliminar completamente una reserva"""
    reserva = get_object_or_404(Reserva, pk=reserva_id)
    
    if request.method == 'POST':
        mesa_nombre = reserva.mesa.nombre
        cliente_nombre = reserva.nombre_cliente
        
        # Corregir estado de mesa antes de eliminar
        corregir_mesa_despues_cancelacion(reserva.mesa.id)
        
        reserva.delete()
        
        # No usar messages.success() para evitar que aparezca en el offcanvas
        # El mensaje se enviará via JSON para mostrar como toast
        
        if request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({
                'success': True,
                'message': f'Reserva de {cliente_nombre} eliminada correctamente.'
            })
        return redirect('reserva_lista')
    
    # GET request - mostrar confirmación
    context = {'reserva': reserva}
    
    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        # Para AJAX, devolvemos solo el HTML del template
        return render(request, 'reservas/reserva_confirm_delete.html', context)
    
    return render(request, 'reservas/reserva_confirm_delete.html', context)


# === VISTAS AJAX ===

def reserva_detalle_ajax(request, mesa_id):
    """Vista AJAX para obtener el detalle de reservas de una mesa"""
    try:
        mesa = get_object_or_404(Mesa, pk=mesa_id)
        
        # Obtener solo las reservas activas (no canceladas) próximas
        reservas = Reserva.objects.filter(
            mesa=mesa,
            fecha_hora_reserva__gte=timezone.now(),
            estado__isnull=True  # Solo reservas activas
        ).order_by('fecha_hora_reserva')
        
        # Verificar si hay reservas próximas
        reserva = reservas.first() if reservas.exists() else None
        
        if not reserva:
            # Si no hay reserva activa, intentar corregir el estado de la mesa
            corregir_mesa_despues_cancelacion(mesa_id)
            return JsonResponse({
                'status': 'updated',
                'message': 'No hay reserva activa para esta mesa. Estado actualizado automáticamente.',
                'new_class': 'bg-success'  # Mesa libre
            })
        
        es_proxima = ReservaService.verificar_reserva_proxima(reserva) if reserva else False
        
        # Obtener lista de empleados para el formulario de iniciar pedido
        empleados = User.objects.filter(is_active=True).order_by('first_name', 'last_name', 'username')
        
        context = {
            'mesa': mesa,
            'reserva': reserva,
            'reservas': reservas,
            'es_proxima': es_proxima,
            'empleados': empleados,
        }
        
        html = render_to_string('reservas/reserva_detalle_offcanvas.html', context, request)
        return JsonResponse({'html': html})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


def verificar_disponibilidad_ajax(request):
    """Vista AJAX para verificar disponibilidad de mesa en tiempo real"""
    if request.method != 'GET':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
    
    try:
        mesa_id = request.GET.get('mesa')
        fecha_str = request.GET.get('fecha')
        hora_str = request.GET.get('hora')
        reserva_id = request.GET.get('reserva_id')  # Para excluir en edición
        
        if not all([mesa_id, fecha_str, hora_str]):
            return JsonResponse({'error': 'Faltan parámetros'}, status=400)
        
        # Obtener la mesa
        mesa = get_object_or_404(Mesa, pk=mesa_id)
        
        # Convertir fecha y hora
        fecha = datetime.datetime.strptime(fecha_str, '%Y-%m-%d').date()
        hora = datetime.datetime.strptime(hora_str, '%H:%M').time()
        fecha_hora_reserva = datetime.datetime.combine(fecha, hora)
        
        # Obtener la reserva a excluir si estamos editando
        reserva_excluir = None
        if reserva_id:
            try:
                reserva_excluir = Reserva.objects.get(pk=reserva_id)
            except Reserva.DoesNotExist:
                pass
        
        # Verificar disponibilidad
        disponibilidad = ReservaService.verificar_disponibilidad_mesa(mesa, fecha_hora_reserva, reserva_excluir)
        
        return JsonResponse({
            'disponible': disponibilidad['disponible'],
            'mensaje_error': disponibilidad['mensaje_error'],
            'mensaje_advertencia': disponibilidad['mensaje_advertencia'],
            'otras_reservas': len(disponibilidad['otras_reservas_dia'])
        })
        
    except Mesa.DoesNotExist:
        return JsonResponse({'error': 'Mesa no encontrada'}, status=404)
    except ValueError as e:
        return JsonResponse({'error': f'Error en formato de fecha/hora: {str(e)}'}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Error interno: {str(e)}'}, status=500)


# === VISTAS PARA INTEGRACIÓN CON PEDIDOS ===

def iniciar_pedido_desde_reserva(request, reserva_id):
    """Vista para iniciar un pedido desde una reserva"""
    reserva = get_object_or_404(Reserva, pk=reserva_id)
    
    if request.method == 'POST':
        try:
            # Obtener el empleado seleccionado
            empleado_id = request.POST.get('empleado_id')
            if not empleado_id:
                return JsonResponse({
                    'success': False,
                    'error': 'Debe seleccionar un mozo para atender la mesa.'
                })
            
            try:
                empleado = User.objects.get(id=empleado_id)
            except User.DoesNotExist:
                return JsonResponse({
                    'success': False,
                    'error': 'El mozo seleccionado no existe.'
                })
            
            # Obtener número de comensales del formulario
            comensales = request.POST.get('comensales', reserva.cantidad_de_comensales)
            try:
                comensales = int(comensales)
                if comensales < 1:
                    raise ValueError
            except (ValueError, TypeError):
                comensales = reserva.cantidad_de_comensales
            
            # Verificar si ya existe un pedido activo para esta mesa
            pedido_existente = Pedido.objects.filter(
                mesa=reserva.mesa,
                finalizado=False
            ).first()
            
            if pedido_existente:
                return JsonResponse({
                    'success': False,
                    'error': f'La mesa {reserva.mesa.numero} ya tiene un pedido activo.'
                })
            
            # Crear nuevo pedido con el empleado asignado
            pedido = Pedido.objects.create(
                empleado=empleado,
                mesa=reserva.mesa,
                comensales=comensales
            )
            
            # Cambiar estado de la mesa a ocupada
            reserva.mesa.estado = 'ocupada'
            reserva.mesa.save()
            
            # Marcar la reserva como completada
            reserva.estado = 'completada'
            reserva.save()
            
            messages.success(request, f'Pedido iniciado para mesa {reserva.mesa.numero} - Mozo: {empleado.get_full_name() or empleado.username}.')
            
            return JsonResponse({
                'success': True,
                'message': f'Pedido iniciado exitosamente para mesa {reserva.mesa.numero}. La mesa ahora está ocupada.',
                'pedido_id': pedido.id,
                'redirect_url': reverse('salon')  # Redirigir al salón principal
            })
            
        except Exception as e:
            return JsonResponse({
                'success': False,
                'error': f'Error al iniciar pedido: {str(e)}'
            })
    
    # GET request - mostrar formulario
    empleados = User.objects.filter(is_active=True).order_by('first_name', 'last_name', 'username')
    context = {
        'reserva': reserva,
        'empleados': empleados
    }
    
    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        html = render_to_string('reservas/iniciar_pedido_form.html', context, request)
        return JsonResponse({'html': html})
    
    return render(request, 'reservas/iniciar_pedido_form.html', context)


# === VERIFICACIÓN DE RESERVAS PARA NOTIFICACIONES ===

def verificar_reservas_hoy_ajax(request):
    """Vista AJAX para verificar si hay nuevas reservas programadas para hoy"""
    if request.method != 'GET':
        return JsonResponse({'error': 'Método no permitido'}, status=405)
    
    try:
        hoy = timezone.now().date()
        
        # Obtener todas las reservas pendientes para hoy
        reservas_hoy = Reserva.objects.filter(
            fecha_hora_reserva__date=hoy,
            estado='pendiente'
        ).select_related('mesa').order_by('fecha_hora_reserva')
        
        # Verificar si hay nuevas reservas (que no se hayan notificado)
        nuevas_reservas = []
        total_reservas = reservas_hoy.count()
        
        # Por simplicidad, consideramos "nuevas" las reservas que están programadas 
        # para las próximas 4 horas (esto se puede personalizar)
        ahora = timezone.now()
        limite_tiempo = ahora + timezone.timedelta(hours=4)
        
        reservas_proximas = reservas_hoy.filter(
            fecha_hora_reserva__lte=limite_tiempo,
            fecha_hora_reserva__gte=ahora
        )
        
        for reserva in reservas_proximas:
            nuevas_reservas.append({
                'id': reserva.id,
                'cliente': reserva.nombre_cliente,
                'mesa': reserva.mesa.numero,
                'hora': reserva.fecha_hora_reserva.strftime('%H:%M'),
                'comensales': reserva.cantidad_de_comensales,
                'mensaje': f'Reserva de {reserva.nombre_cliente} para mesa {reserva.mesa.numero} a las {reserva.fecha_hora_reserva.strftime("%H:%M")}'
            })
        
        return JsonResponse({
            'success': True,
            'total_reservas_hoy': total_reservas,
            'reservas_proximas': len(nuevas_reservas),
            'nuevas_reservas': nuevas_reservas
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


def reserva_detalle_offcanvas(request, reserva_id):
    """Vista AJAX para mostrar el detalle completo de una reserva en offcanvas"""
    reserva = get_object_or_404(Reserva, pk=reserva_id)
    
    # Obtener información adicional
    mesa = reserva.mesa
    
    # Verificar si la reserva es próxima (dentro de las próximas 2 horas)
    ahora = timezone.now()
    es_proxima = (reserva.fecha_hora_reserva - ahora).total_seconds() <= 2 * 3600 and reserva.fecha_hora_reserva >= ahora
    
    # Verificar si hay un pedido asociado
    pedido_activo = Pedido.objects.filter(mesa=mesa, finalizado=False).first()
    
    # Obtener lista de empleados para el formulario de iniciar pedido (si es necesario)
    empleados = User.objects.filter(is_active=True).order_by('first_name', 'last_name', 'username')
    
    context = {
        'reserva': reserva,
        'mesa': mesa,
        'es_proxima': es_proxima,
        'pedido_activo': pedido_activo,
        'empleados': empleados,
        'fecha_formateada': reserva.fecha_hora_reserva.strftime('%d/%m/%Y'),
        'hora_formateada': reserva.fecha_hora_reserva.strftime('%H:%M'),
        'tiempo_restante': (reserva.fecha_hora_reserva - ahora).total_seconds() if reserva.fecha_hora_reserva > ahora else 0,
    }
    
    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        html = render_to_string('reservas/reserva_detalle_lista_offcanvas.html', context, request)
        return JsonResponse({
            'success': True,
            'html': html,
            'reserva_info': {
                'id': reserva.id,
                'cliente': reserva.nombre_cliente,
                'mesa_numero': mesa.numero,
                'fecha_hora': reserva.fecha_hora_reserva.strftime('%d/%m/%Y %H:%M'),
                'estado': reserva.estado or 'activa',
                'es_proxima': es_proxima
            }
        })
    
    return render(request, 'reservas/reserva_detalle.html', context)