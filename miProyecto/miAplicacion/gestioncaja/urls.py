# URLs para gestioncaja
from django.urls import path
from . import views

urlpatterns = [
    path('abrir/', views.abrir_caja, name='abrir_caja'),
    path('cerrar/<int:apertura_id>/', views.cerrar_caja, name='cerrar_caja'),
    path('detalle/<int:apertura_id>/', views.caja_detalle, name='caja_detalle'),
    path('cerrada/<int:apertura_id>/', views.caja_cerrada, name='caja_cerrada'),
]
