from django.urls import path
from . import views

urlpatterns = [
    path('', views.reserva_lista, name='reserva_lista'),
    path('buscar/', views.reserva_buscar_ajax, name='reserva_buscar_ajax'),
    path('crear/', views.reserva_crear, name='reserva_crear'),
    path('<int:reserva_id>/editar/', views.reserva_editar, name='reserva_editar'),
    path('<int:reserva_id>/eliminar/', views.reserva_eliminar, name='reserva_eliminar'),
    path('<int:reserva_id>/cancelar/', views.reserva_cancelar, name='reserva_cancelar'),
    path('<int:reserva_id>/detalle/', views.reserva_detalle_offcanvas, name='reserva_detalle_offcanvas'),
    path('mesa/<int:mesa_id>/detalle/', views.reserva_detalle_ajax, name='reserva_detalle_ajax'),
    path('<int:reserva_id>/iniciar-pedido/', views.iniciar_pedido_desde_reserva, name='iniciar_pedido_desde_reserva'),
    path('verificar-disponibilidad/', views.verificar_disponibilidad_ajax, name='verificar_disponibilidad_ajax'),
    path('verificar-reservas-hoy/', views.verificar_reservas_hoy_ajax, name='verificar_reservas_hoy_ajax'),
]