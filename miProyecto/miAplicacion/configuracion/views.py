# Vistas para configuración
from django.shortcuts import render, redirect, get_object_or_404
from django.http import HttpResponse, JsonResponse
from django.template.loader import render_to_string
from django.views.generic import ListView, CreateView, UpdateView, DeleteView
from django.urls import reverse_lazy
from django.contrib import messages
from miAplicacion.principal.models import TipoDePago
from .models import ConfiguracionReservas, ConfiguracionGeneral
from .forms import TipoDePagoForm, ConfiguracionReservasForm, ConfiguracionGeneralForm

def configuracion(request):
    """Vista principal de configuración"""
    return render(request, 'configuracion/configurar.html')

def configuracion_general(request):
    """Vista para configurar los ajustes generales del sistema"""
    # Obtener la configuración actual o crear una por defecto
    config = ConfiguracionGeneral.obtener_configuracion()
    
    if request.method == 'POST':
        form = ConfiguracionGeneralForm(request.POST, instance=config)
        if form.is_valid():
            form.save()
            
            # Si es una petición AJAX, devolver JSON
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({
                    'success': True,
                    'message': 'Configuración general actualizada correctamente.'
                })
            
            messages.success(request, "Configuración general actualizada correctamente.")
            return redirect('configuracion_general')
        else:
            # Si hay errores en el formulario y es AJAX
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({
                    'success': False,
                    'message': 'Error en los datos del formulario.',
                    'errors': form.errors
                })
    else:
        form = ConfiguracionGeneralForm(instance=config)
    
    # Información adicional sobre las grillas
    grilla_info = config.get_grilla_info()
    
    return render(request, 'configuracion/configuracion_general.html', {
        'form': form,
        'config': config,
        'grilla_info': grilla_info,
        'active': 'config_general'
    })

def configuracion_reservas(request):
    """Vista para configurar los ajustes de reservas"""
    # Obtener la configuración actual o crear una por defecto
    config = ConfiguracionReservas.obtener_configuracion()
    
    if request.method == 'POST':
        form = ConfiguracionReservasForm(request.POST, instance=config)
        if form.is_valid():
            form.save()
            messages.success(request, "Configuración de reservas actualizada correctamente.")
            return redirect('configuracion_reservas')
    else:
        form = ConfiguracionReservasForm(instance=config)
    
    return render(request, 'configuracion/reservas/configuracion_reservas.html', {
        'form': form,
        'active': 'config_reservas'
    })

class TipoDePagoListView(ListView):
    model = TipoDePago
    template_name = 'configuracion/tipodepago/tipodepagolista.html'
    context_object_name = 'tipodepagos'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['active'] = 'tipodepago'
        return context
    
    def get_queryset(self):
        # Mostrar solo los tipos de pago activos por defecto
        queryset = TipoDePago.objects.all()
        
        # Si hay un parámetro de búsqueda, filtramos por nombre
        buscar = self.request.GET.get('buscar')
        if buscar:
            queryset = queryset.filter(nombre__icontains=buscar)
            
        # Ordenar alfabéticamente
        return queryset.order_by('nombre')

class TipoDePagoCreateView(CreateView):
    model = TipoDePago
    form_class = TipoDePagoForm
    template_name = 'configuracion/tipodepago/tipodepagoform.html'
    success_url = reverse_lazy('tipodepagolista')
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['active'] = 'tipodepago'
        context['titulo'] = 'Nuevo Tipo de Pago'
        return context

class TipoDePagoUpdateView(UpdateView):
    model = TipoDePago
    form_class = TipoDePagoForm
    template_name = 'configuracion/tipodepago/tipodepagoform.html'
    success_url = reverse_lazy('tipodepagolista')
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['active'] = 'tipodepago'
        context['titulo'] = 'Editar Tipo de Pago'
        return context

class TipoDePagoDeleteView(DeleteView):
    model = TipoDePago
    template_name = 'configuracion/tipodepago/tipodepagoeliminar.html'
    success_url = reverse_lazy('tipodepagolista')
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['active'] = 'tipodepago'
        return context

# Vista AJAX para cargar la tabla de tipos de pago
def tipodepago_tabla_ajax(request):
    tipodepagos = TipoDePago.objects.all().order_by('nombre')
    buscar = request.GET.get('buscar', '')
    if buscar:
        tipodepagos = tipodepagos.filter(nombre__icontains=buscar)
    
    html = render_to_string('configuracion/tipodepago/_tipodepago_tabla.html', {
        'tipodepagos': tipodepagos
    })
    
    return JsonResponse({'html': html})