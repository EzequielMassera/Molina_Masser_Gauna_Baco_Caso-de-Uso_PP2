from django.urls import path, include
from miAplicacion.principal import views as principal_views
from django.shortcuts import redirect

def redirect_proveedorlista(request):
    return redirect('/administracion/proveedorlista')

def redirect_compralista(request):
    return redirect('/administracion/compralista')

urlpatterns = [
    path('proveedorlista', redirect_proveedorlista),
    path('compralista', redirect_compralista),
    # Añade esta línea para manejar las peticiones AJAX directamente en la raíz
    path('ajax/cargar_zona/<int:zona_id>/', principal_views.cargar_zona_ajax, name='cargar_zona_ajax'),
    path('administracion/', include('miAplicacion.administracion.urls')),
    path('principal/', include('miAplicacion.principal.urls')),
    path('reservas/', include('miAplicacion.reservas.urls')),
    path('gestioncaja/', include('miAplicacion.gestioncaja.urls')),
    path('configuracion/', include('miAplicacion.configuracion.urls')),
]