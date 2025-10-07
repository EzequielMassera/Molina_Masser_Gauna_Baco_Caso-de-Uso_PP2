from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse, HttpResponseBadRequest, HttpResponse
from django.template.loader import render_to_string
from django.db.models import Max, Sum
from django.utils import timezone
import json
import io
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from .models import Zona, Mesa, Pedido, Comanda_Parcial, TipoDePago
from .forms import ZonaForm, MesaForm, PedidoInicialForm, ComandaParcialForm
from miAplicacion.gestioncaja.models import AperturaCaja

# VISTA PRINCIPAL DEL SALÓN
def salon(request):
    # Actualizar reservas expiradas automáticamente
    from miAplicacion.reservas.models import Reserva
    Reserva.update_expired_reservations()
    
    # Verificar y actualizar mesas con reservas próximas
    from miAplicacion.reservas.tasks import actualizar_estado_mesas_reservadas
    resultado = actualizar_estado_mesas_reservadas()
    # Registrar los resultados en el log del servidor para depuración
    if resultado['mesas_corregidas'] > 0:
        print(f"Estado de mesas actualizado: {resultado['mesas_reservadas']} reservadas, {resultado['mesas_corregidas']} corregidas")
    
    # Obtener configuración de grilla
    from miAplicacion.configuracion.models import ConfiguracionGeneral
    config_general = ConfiguracionGeneral.obtener_configuracion()
    
    zonas = Zona.objects.all()
    active_zona = zonas.first()
    mesas = []
    
    if active_zona:
        # Usando la relación inversa 'mesas' definida en el modelo Zona (related_name)
        mesas = active_zona.mesas.all()

    context = {
        'zonas': zonas,
        'active_zona': active_zona,
        'mesas': mesas,
        'grilla_class': config_general.tamaño_grilla_salon,
        'config_general': config_general
    }
    return render(request, 'principal/index.html', context)

# Vista para actualizar el estado de una mesa específica
def actualizar_estado_mesa(request, mesa_id):
    """Vista para actualizar el estado de una mesa según sus reservas actuales"""
    from miAplicacion.reservas.models import Reserva
    
    if request.headers.get('x-requested-with') != 'XMLHttpRequest':
        return HttpResponseBadRequest("Solo se permiten solicitudes AJAX")
    
    mesa = get_object_or_404(Mesa, pk=mesa_id)
    estado_anterior = mesa.estado
    
    # Verificar si hay una reserva activa (no cancelada) para esta mesa
    tiene_reserva = Reserva.objects.filter(
        mesa=mesa,
        fecha_hora_reserva__gt=timezone.now(),
        estado__isnull=True  # CRÍTICO: Solo reservas activas (no canceladas)
    ).exists()
    
    # Verificar si hay un pedido activo para esta mesa
    tiene_pedido = Pedido.objects.filter(
        mesa=mesa,
        finalizado=False
    ).exists()
    
    # Actualizar el estado según la situación actual
    if tiene_pedido:
        mesa.estado = 'ocupada'
    elif tiene_reserva:
        from miAplicacion.reservas.tasks import verificar_reserva_proxima
        reserva = Reserva.objects.filter(
            mesa=mesa,
            fecha_hora_reserva__gt=timezone.now(),
            estado__isnull=True  # CRÍTICO: Solo reservas activas (no canceladas)
        ).order_by('fecha_hora_reserva').first()
        
        if reserva and verificar_reserva_proxima(reserva):
            mesa.estado = 'reservada'
        else:
            mesa.estado = 'libre'
    else:
        mesa.estado = 'libre'
    
    # Solo guardar si hubo un cambio real en el estado
    if mesa.estado != estado_anterior:
        mesa.save()
        
    return JsonResponse({
        'success': True,
        'mesa_id': mesa.id,
        'estado_anterior': estado_anterior,
        'estado_actual': mesa.estado
    })

# VISTAS AJAX PARA ZONAS
def cargar_zona_ajax(request, zona_id):
    active_zona = get_object_or_404(Zona, id=zona_id)
    # Podemos usar la relación inversa 'mesas' definida en el modelo Zona (related_name)
    mesas = active_zona.mesas.all()
    context = {
        'active_zona': active_zona,
        'mesas': mesas
    }
    return render(request, 'principal/_salon_grid.html', context)

def zona_crear_ajax(request):
    if request.method == 'POST':
        form = ZonaForm(request.POST)
        if form.is_valid():
            zona = form.save()
            return JsonResponse({
                'success': True,
                'zona': { 'id': zona.id, 'nombre': zona.nombre },
                'action': 'created'
            })
        return render(request, 'principal/_zona_form.html', {'form': form, 'zona': None}, status=400)
    
    form = ZonaForm()
    return render(request, 'principal/_zona_form.html', {'form': form, 'zona': None})

def zona_editar_ajax(request, zona_id):
    zona = get_object_or_404(Zona, id=zona_id)
    if request.method == 'POST':
        form = ZonaForm(request.POST, instance=zona)
        if form.is_valid():
            zona = form.save()
            return JsonResponse({
                'success': True,
                'zona': { 'id': zona.id, 'nombre': zona.nombre },
                'action': 'updated'
            })
        return render(request, 'principal/_zona_form.html', {'form': form, 'zona': zona}, status=400)

    form = ZonaForm(instance=zona)
    return render(request, 'principal/_zona_form.html', {'form': form, 'zona': zona})

def zona_eliminar_ajax(request, zona_id):
    zona = get_object_or_404(Zona, id=zona_id)
    if request.method == 'POST':
        zona_eliminada_id = zona.id
        zona.delete()
        return JsonResponse({'success': True, 'zona_id': zona_eliminada_id})

    return render(request, 'principal/_zona_confirm_delete.html', {'zona': zona})

# VISTAS AJAX PARA MESAS (MODO EDICIÓN)
def mesa_crear_ajax(request):
    next_numero = Mesa.objects.all().aggregate(Max('numero'))['numero__max'] or 0
    next_numero += 1
    
    initial_data = {
        'numero': next_numero,
        'zona': request.GET.get('zona_id'),
        'posicion_x': request.GET.get('x'),
        'posicion_y': request.GET.get('y'),
    }

    if request.method == 'POST':
        form = MesaForm(request.POST)
        if form.is_valid():
            mesa = form.save()
            return JsonResponse({'success': True, 'action': 'refrescar_zona'})
        
        return render(request, 'principal/_mesa_form.html', {'form': form}, status=400)

    form = MesaForm(initial=initial_data)
    return render(request, 'principal/_mesa_form.html', {'form': form})

def mesa_editar_ajax(request, mesa_id):
    mesa = get_object_or_404(Mesa, id=mesa_id)
    if request.method == 'POST':
        form = MesaForm(request.POST, instance=mesa)
        if form.is_valid():
            form.save()
            return JsonResponse({'success': True, 'action': 'refrescar_zona'})
        return render(request, 'principal/_mesa_form.html', {'form': form}, status=400)
    
    form = MesaForm(instance=mesa)
    return render(request, 'principal/_mesa_form.html', {'form': form})

def mesa_eliminar_ajax(request, mesa_id):
    mesa = get_object_or_404(Mesa, id=mesa_id)
    if request.method == 'POST':
        mesa.delete()
        return JsonResponse({'success': True, 'action': 'refrescar_zona'})
    
    return render(request, 'principal/_mesa_confirm_delete.html', {'mesa': mesa})

def mesa_mover_ajax(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            mesa = get_object_or_404(Mesa, id=data.get('mesa_id'))
            mesa.posicion_x = data.get('x')
            mesa.posicion_y = data.get('y')
            mesa.save()
            return JsonResponse({'success': True})
        except (json.JSONDecodeError, KeyError, TypeError, Mesa.DoesNotExist):
            return HttpResponseBadRequest('Datos inválidos o mesa no encontrada.')
    
    return HttpResponseBadRequest('Solo se permiten peticiones POST.')

# VISTAS AJAX PARA PEDIDOS (MODO NORMAL)
def verificar_caja_abierta():
    """
    Función auxiliar que verifica si hay una caja abierta en el sistema.
    Returns:
        tuple: (hay_caja_abierta, caja_abierta)
    """
    # Aquí debemos usar directamente AperturaCaja ya que no tenemos una relación preexistente
    # para consultar cajas abiertas. Es un uso apropiado del modelo importado.
    caja_abierta = AperturaCaja.objects.filter(abierta=True).first()
    return (caja_abierta is not None, caja_abierta)

def actualizar_total_pedido(pedido):
    """
    Función auxiliar que actualiza el total de un pedido basado en sus comandas.
    Args:
        pedido: Instancia del modelo Pedido
    """
    # Correctamente usa la relación 'comandas' (related_name) definida en el modelo Comanda_Parcial
    total_pedido = pedido.comandas.aggregate(total=Sum('subtotal'))['total']
    pedido.total = total_pedido or 0
    pedido.save()

def mesa_accion_ajax(request, mesa_id):
    mesa = get_object_or_404(Mesa, id=mesa_id)

    if mesa.estado == 'libre':
        # Verificar si hay una caja abierta antes de permitir la creación del pedido
        hay_caja_abierta, caja_abierta = verificar_caja_abierta()
        if not hay_caja_abierta:
            return JsonResponse({
                'success': False,
                'message': 'No hay una caja abierta. Debe abrir una caja antes de crear pedidos.',
                'redirect': '/gestioncaja/abrir/'  # URL a la que redirigir para abrir caja
            }, status=400)

        if request.method == 'POST':
            form = PedidoInicialForm(request.POST)
            if form.is_valid():
                pedido = form.save(commit=False)
                pedido.mesa = mesa
                pedido.apertura = caja_abierta  # Asignar la caja abierta al pedido
                pedido.save()
                mesa.estado = 'ocupada'
                mesa.save()
                return JsonResponse({
                    'success': True, 
                    'action': 'refrescar_zona',
                    'pedido_id': pedido.id
                })
            return render(request, 'principal/_pedido_iniciar_form.html', {'form': form, 'mesa': mesa}, status=400)
        
        form = PedidoInicialForm()
        return render(request, 'principal/_pedido_iniciar_form.html', {'form': form, 'mesa': mesa})

    elif mesa.estado in ['ocupada', 'pagada']:
        # Podríamos usar la relación inversa desde Mesa a Pedido si existiera,
        # pero no hay un related_name definido en el modelo Pedido para mesa,
        # así que esta consulta directa es adecuada
        pedido_activo = Pedido.objects.filter(mesa=mesa, finalizado=False).first()
        if not pedido_activo:
            mesa.estado = 'libre'
            mesa.save()
            return JsonResponse({'success': True, 'action': 'refrescar_zona'})
        
        # Correctamente usa la relación 'comandas' (related_name) definida en Comanda_Parcial
        comandas = pedido_activo.comandas.all().order_by('id')
        form = ComandaParcialForm()
        # Obtener todos los tipos de pago disponibles
        # Aquí necesitamos usar directamente TipoDePago ya que queremos TODOS los tipos de pago,
        # no solo los asociados a un pedido específico
        tipos_de_pago = TipoDePago.objects.all().order_by('nombre')
        context = { 
            'pedido': pedido_activo, 
            'comandas': comandas, 
            'form': form,
            'tipos_de_pago': tipos_de_pago
        }
        return render(request, 'principal/_pedido_detalle_form.html', context)
        
    else: # Mesa reservada
        return JsonResponse({'success': False, 'message': 'Esta mesa está reservada.'}, status=400)

def pedido_agregar_item_ajax(request, pedido_id):
    pedido = get_object_or_404(Pedido, id=pedido_id, finalizado=False)
    if request.method == 'POST':
        # Verificar que haya datos en POST
        print("Datos POST recibidos:", request.POST)
        
        # Primero, creamos un formulario vacío para poder usar la queryset
        form_inicial = ComandaParcialForm()
        
        # Verificar si tenemos nombre de producto pero no ID o si tenemos un ID de backup
        producto_busqueda = request.POST.get('producto_busqueda', '').strip()
        carta_id = request.POST.get('carta', '').strip()
        producto_id_backup = request.POST.get('producto_id_backup', '').strip()
        
        # Si tenemos un ID de backup, usarlo
        if producto_id_backup:
            print(f"Usando ID de backup: {producto_id_backup}")
            request.POST = request.POST.copy()
            request.POST['carta'] = producto_id_backup
        # Si tenemos nombre de producto pero no ID, intentamos buscar el producto
        elif producto_busqueda and not carta_id:
            print(f"Buscando producto por nombre: '{producto_busqueda}'")
            try:
                # Usamos el campo carta de Comanda_Parcial para acceder a la carta
                # Usamos la misma queryset que se usa en el formulario
                queryset = form_inicial.fields['carta'].queryset
                
                # Buscar el producto por nombre exacto
                producto = queryset.filter(articulo=producto_busqueda).first()
                
                # Si no se encuentra por nombre exacto, intentar una búsqueda insensible a mayúsculas/minúsculas
                if not producto:
                    print(f"No encontrado por nombre exacto, intentando búsqueda case-insensitive")
                    for carta_item in queryset.all():
                        if carta_item.articulo.lower() == producto_busqueda.lower():
                            producto = carta_item
                            break
                
                if producto:
                    print(f"Producto encontrado por nombre: {producto.id} - {producto.articulo}")
                    # Modificar el POST para incluir el ID del producto
                    request.POST = request.POST.copy()
                    request.POST['carta'] = str(producto.id)
                else:
                    print(f"No se encontró ningún producto con nombre '{producto_busqueda}'")
            except Exception as e:
                print(f"Error al buscar producto por nombre: {str(e)}")
        
        # Ahora creamos el formulario con los datos del POST (posiblemente modificados)
        form = ComandaParcialForm(request.POST)
        if form.is_valid():
            carta_id = form.cleaned_data['carta'].id
            cantidad = form.cleaned_data['cantidad']
            
            # Verificar si ya existe una comanda con este producto
            comanda_existente = pedido.comandas.filter(carta_id=carta_id).first()
            es_actualizacion = False
            
            if comanda_existente:
                # Actualizar la comanda existente
                es_actualizacion = True
                comanda_existente.cantidad += cantidad
                comanda_existente.subtotal = comanda_existente.carta.precio * comanda_existente.cantidad
                comanda_existente.save()
                comanda = comanda_existente
            else:
                # Crear una nueva comanda
                comanda = form.save(commit=False)
                comanda.pedido = pedido
                comanda.subtotal = comanda.carta.precio * comanda.cantidad
                comanda.save()

            total_pedido = pedido.comandas.aggregate(total=Sum('subtotal'))['total']
            pedido.total = total_pedido or 0
            pedido.save()

            # Formato para el nuevo elemento HTML (adaptado para nuestro diseño)
            comanda_html = f'''
                <div class="item-pedido d-flex justify-content-between align-items-center" data-comanda-id="{comanda.id}" data-carta-id="{comanda.carta.id}">
                    <div class="item-info">
                        <span class="item-cantidad">{comanda.cantidad}x</span>
                        <span class="item-nombre">{comanda.carta.articulo}</span>
                    </div>
                    <span class="item-precio">${comanda.subtotal:.0f}</span>
                </div>
            '''
            return JsonResponse({
                'success': True,
                'comanda_html': comanda_html,
                'total': f"{pedido.total:.0f}",
                'comanda_id': comanda.id,
                'es_actualizacion': es_actualizacion,
                'cantidad': comanda.cantidad,
                'subtotal': f"{comanda.subtotal:.0f}",
                'precio_unitario': f"{comanda.carta.precio:.0f}"
            })
        else:
            # Si hay errores de validación, enviarlos en la respuesta
            print("Errores de validación:", form.errors)
            return JsonResponse({'success': False, 'errors': form.errors.as_json()}, status=400)
    
    return JsonResponse({'success': False, 'error': 'Método no permitido o datos inválidos'}, status=400)

# --- VISTAS NUEVAS PARA CERRAR Y CANCELAR PEDIDOS ---
def pedido_cerrar_ajax(request, pedido_id):
    pedido = get_object_or_404(Pedido, id=pedido_id, finalizado=False)
    
    # Verificar que haya una caja abierta antes de finalizar el pedido
    hay_caja_abierta, caja_abierta = verificar_caja_abierta()
    if not hay_caja_abierta:
        return JsonResponse({
            'success': False,
            'message': 'No hay una caja abierta. Debe abrir una caja antes de finalizar pedidos.',
            'redirect': '/gestioncaja/abrir/'
        }, status=400)
    
    if request.method == 'POST':
        # Verificar si se proporcionó el tipo de pago
        tipo_pago_id = request.POST.get('tipo_pago')
        if not tipo_pago_id:
            return JsonResponse({
                'success': False,
                'message': 'Debe seleccionar un tipo de pago para finalizar el pedido.'
            }, status=400)
        
        try:
            # Aquí necesitamos usar directamente TipoDePago ya que queremos buscar por ID específico.
            # La ForeignKey en pedido es solo una referencia, no una forma de consultar todos los tipos de pago.
            tipo_pago = TipoDePago.objects.get(id=tipo_pago_id)
            pedido.tipo_de_pago = tipo_pago
        except TipoDePago.DoesNotExist:
            return JsonResponse({
                'success': False,
                'message': 'El tipo de pago seleccionado no es válido.'
            }, status=400)
        
        pedido.finalizado = True
        pedido.fecha_hora_fin = timezone.now()
        # Asegurarse de que el pedido está asociado a la caja abierta
        if not pedido.apertura:
            pedido.apertura = caja_abierta
        pedido.save()

        mesa = pedido.mesa
        mesa.estado = 'libre' # O podrías tener un estado intermedio como 'limpieza'
        mesa.save()

        return JsonResponse({'success': True, 'action': 'refrescar_zona'})
    return HttpResponseBadRequest('Solo se permiten peticiones POST.')

def pedido_cancelar_ajax(request, pedido_id):
    pedido = get_object_or_404(Pedido, id=pedido_id, finalizado=False)
    
    # Verificar que haya una caja abierta antes de cancelar el pedido
    hay_caja_abierta, caja_abierta = verificar_caja_abierta()
    if not hay_caja_abierta:
        return JsonResponse({
            'success': False,
            'message': 'No hay una caja abierta. Debe abrir una caja antes de cancelar pedidos.',
            'redirect': '/gestioncaja/abrir/'
        }, status=400)
    
    if request.method == 'POST':
        mesa = pedido.mesa
        # Borramos el pedido y todos sus items en cascada
        pedido.delete()

        # Liberamos la mesa
        mesa.estado = 'libre'
        mesa.save()
        
        return JsonResponse({'success': True, 'action': 'refrescar_zona'})
    return HttpResponseBadRequest('Solo se permiten peticiones POST.')

def generar_ticket_parcial_pdf(request, pedido_id):
    """
    Genera un ticket parcial en formato PDF con los datos actuales del pedido.
    Incluye: hora, mozo, zona, mesa y detalle de pedido sin precios.
    """
    # Obtener el pedido
    pedido = get_object_or_404(Pedido, id=pedido_id)
    
    # Crear un buffer para el PDF
    buffer = io.BytesIO()
    
    # Configurar el PDF - usando un tamaño más adecuado para un ticket
    ancho = 8 * cm  # 8 centímetros de ancho
    alto = min(29.7 * cm, 5 * cm + (len(pedido.comandas.all()) * 0.8 * cm))  # Alto adaptativo según cantidad de productos
    
    p = SimpleDocTemplate(
        buffer,
        pagesize=(ancho, alto),
        rightMargin=0.5*cm,
        leftMargin=0.5*cm,
        topMargin=0.5*cm,
        bottomMargin=0.5*cm
    )
    
    # Estilos para el documento
    styles = getSampleStyleSheet()
    styleN = styles["Normal"]
    styleN.fontSize = 9  # Tamaño más pequeño para caber en el ticket
    
    styleH = styles["Heading1"]
    styleH.alignment = 1  # Centrado
    styleH.fontSize = 12
    
    # Estilo para el pie de página
    stylePie = ParagraphStyle(
        'pie', 
        parent=styleN, 
        alignment=1,  # Centrado
        fontSize=7,
        textColor=colors.gray
    )
    
    # Crear elementos del documento
    elementos = []
    
    # Título
    elementos.append(Paragraph("COMANDA PARCIAL", styleH))
    elementos.append(Spacer(1, 0.5*cm))
    
    # Fecha y hora
    fecha_hora = pedido.fecha_hora_inicio.strftime("%d/%m/%Y %H:%M")
    elementos.append(Paragraph(f"<b>Fecha/Hora:</b> {fecha_hora}", styleN))
    
    # Mozo/Empleado
    mozo = pedido.empleado.get_full_name() if pedido.empleado else "No asignado"
    elementos.append(Paragraph(f"<b>Mozo:</b> {mozo}", styleN))
    
    # Mesa y Zona
    zona = pedido.mesa.zona.nombre
    mesa = pedido.mesa.numero
    elementos.append(Paragraph(f"<b>Ubicación:</b> {zona} - Mesa {mesa}", styleN))
    
    # Comensales
    elementos.append(Paragraph(f"<b>Comensales:</b> {pedido.comensales}", styleN))
    elementos.append(Spacer(1, 0.5*cm))
    
    # Detalle del pedido
    elementos.append(Paragraph("<b>DETALLE DEL PEDIDO:</b>", styleN))
    elementos.append(Spacer(1, 0.3*cm))
    
    # Crear la tabla de productos
    datos = [["Cant.", "Producto"]]
    
    # Agregar comandas al detalle
    comandas = pedido.comandas.all().order_by('id')
    for comanda in comandas:
        datos.append([
            str(comanda.cantidad),
            comanda.carta.articulo
        ])
    
    # Si no hay comandas, mostrar mensaje
    if not comandas:
        datos.append(["", "No hay productos en el pedido"])
    
    # Crear la tabla con el detalle
    tabla = Table(datos, colWidths=[1.5*cm, 5*cm])
    
    # Estilo de la tabla
    estilo_tabla = TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 1), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
    ])
    
    tabla.setStyle(estilo_tabla)
    elementos.append(tabla)
    
    # Agregar número de pedido
    elementos.append(Spacer(1, 0.5*cm))
    elementos.append(Paragraph(f"<b>Pedido #:</b> {pedido.id}", styleN))
    
    # Agregar nota al pie
    elementos.append(Spacer(1, 0.8*cm))
    elementos.append(Paragraph("Ticket para uso interno - No válido como factura", stylePie))
    elementos.append(Paragraph(timezone.now().strftime("%d/%m/%Y %H:%M:%S"), stylePie))
    
    # Construir el PDF
    p.build(elementos)
    
    # Preparar la respuesta
    buffer.seek(0)
    response = HttpResponse(buffer.getvalue(), content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="ticket_parcial_{pedido_id}.pdf"'
    
    return response
