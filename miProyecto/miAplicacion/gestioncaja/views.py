# Vistas para gestioncaja
from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.utils import timezone
from .models import Caja, AperturaCaja
from .forms import AperturaCajaForm

def abrir_caja(request):
    """Vista para abrir una caja."""
    
    # Verificar si ya hay una caja abierta
    caja_abierta = AperturaCaja.objects.filter(abierta=True).first()
    if caja_abierta:
        return render(request, 'gestioncaja/caja_ya_abierta.html', {'caja': caja_abierta})
    
    # Crear una caja predeterminada si no hay usuario autenticado
    if not request.user.is_authenticated:
        caja, created = Caja.objects.get_or_create(
            nombre="Caja Principal",
            defaults={'nombre': "Caja Principal"}
        )
    else:
        # Obtener o crear una caja para el usuario actual
        caja, created = Caja.objects.get_or_create(
            usuario=request.user,
            defaults={'nombre': f'Caja de {request.user.username}'}
        )
    
    if request.method == 'POST':
        form = AperturaCajaForm(request.POST)
        if form.is_valid():
            apertura = form.save(commit=False)
            apertura.caja = caja
            apertura.fecha_hora_apertura = timezone.now()
            apertura.abierta = True
            apertura.save()
            return redirect('caja_detalle', apertura_id=apertura.id)
    else:
        form = AperturaCajaForm(initial={'saldo_inicial': 0})
    
    return render(request, 'gestioncaja/abrir_caja.html', {'form': form, 'caja': caja})

def cerrar_caja(request, apertura_id):
    """Vista para cerrar una caja abierta."""
    apertura = get_object_or_404(AperturaCaja, id=apertura_id, abierta=True)
    
    if request.method == 'POST':
        saldo_final = request.POST.get('saldo_final')
        observaciones = request.POST.get('observaciones', '')
        
        apertura.fecha_hora_cierre = timezone.now()
        apertura.saldo_final = saldo_final
        apertura.observaciones = observaciones
        apertura.abierta = False
        apertura.save()
        
        return redirect('caja_cerrada', apertura_id=apertura.id)
    
    return render(request, 'gestioncaja/cerrar_caja.html', {'apertura': apertura})

def caja_detalle(request, apertura_id):
    """Vista para ver detalles de una caja abierta."""
    apertura = get_object_or_404(AperturaCaja, id=apertura_id)
    return render(request, 'gestioncaja/caja_detalle.html', {'apertura': apertura})

def caja_cerrada(request, apertura_id):
    """Vista para mostrar información después de cerrar caja."""
    apertura = get_object_or_404(AperturaCaja, id=apertura_id, abierta=False)
    return render(request, 'gestioncaja/caja_cerrada.html', {'apertura': apertura})
