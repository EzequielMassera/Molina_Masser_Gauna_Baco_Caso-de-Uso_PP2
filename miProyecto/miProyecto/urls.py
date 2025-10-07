from django.contrib import admin
from django.urls import path, include
from django.shortcuts import redirect

# Función para redirigir la raíz a principal/
def redirect_to_principal(request):
    return redirect('salon')  # Redirigir a la vista de salon usando su name

urlpatterns = [
    path('admin/', admin.site.urls),
    # Asegúrate de que la app principal esté incluida con el prefijo 'principal/'
    path('principal/', include('miAplicacion.principal.urls')),
    path('', redirect_to_principal, name='index'),  # Ruta raíz redirige a principal
    path('', include('miAplicacion.urls')),  # Resto de rutas
]