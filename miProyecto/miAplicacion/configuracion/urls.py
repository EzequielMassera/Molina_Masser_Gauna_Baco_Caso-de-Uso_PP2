# URLs para configuración
from django.urls import path
from . import views

urlpatterns = [
    path('', views.configuracion, name='configuracion'),
    path('general/', views.configuracion_general, name='configuracion_general'),
    path('tipodepago/', views.TipoDePagoListView.as_view(), name='tipodepagolista'),
    path('tipodepago/nuevo/', views.TipoDePagoCreateView.as_view(), name='tipodepago_nuevo'),
    path('tipodepago/<int:pk>/editar/', views.TipoDePagoUpdateView.as_view(), name='tipodepago_editar'),
    path('tipodepago/<int:pk>/eliminar/', views.TipoDePagoDeleteView.as_view(), name='tipodepago_eliminar'),
    path('tipodepago/ajax/', views.tipodepago_tabla_ajax, name='tipodepago_tabla_ajax'),
    path('reservas/', views.configuracion_reservas, name='configuracion_reservas'),
]