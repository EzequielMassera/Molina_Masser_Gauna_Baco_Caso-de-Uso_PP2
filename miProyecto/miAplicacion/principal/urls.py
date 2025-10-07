from django.urls import path
from . import views

urlpatterns = [
    path('', views.salon, name='salon'),
    path('ajax/cargar_zona/<int:zona_id>/', views.cargar_zona_ajax, name='cargar_zona_ajax'),
    path('ajax/actualizar_estado_mesa/<int:mesa_id>/', views.actualizar_estado_mesa, name='actualizar_estado_mesa'),
    path('ajax/zonas/crear/', views.zona_crear_ajax, name='zona_crear_ajax'),
    path('ajax/zonas/editar/<int:zona_id>/', views.zona_editar_ajax, name='zona_editar_ajax'),
    path('ajax/zonas/eliminar/<int:zona_id>/', views.zona_eliminar_ajax, name='zona_eliminar_ajax'),
    path('ajax/mesas/crear/', views.mesa_crear_ajax, name='mesa_crear_ajax'),
    path('ajax/mesas/editar/<int:mesa_id>/', views.mesa_editar_ajax, name='mesa_editar_ajax'),
    path('ajax/mesas/eliminar/<int:mesa_id>/', views.mesa_eliminar_ajax, name='mesa_eliminar_ajax'),
    path('ajax/mesas/mover/', views.mesa_mover_ajax, name='mesa_mover_ajax'),
    path('ajax/mesas/<int:mesa_id>/accion/', views.mesa_accion_ajax, name='mesa_iniciar_pedido'),

    # --- URLs para pedidos ---
    path('ajax/pedidos/<int:pedido_id>/agregar_item/', views.pedido_agregar_item_ajax, name='pedido_agregar_item'),
    path('ajax/pedidos/<int:pedido_id>/cerrar/', views.pedido_cerrar_ajax, name='pedido_cerrar'),
    path('ajax/pedidos/<int:pedido_id>/cancelar/', views.pedido_cancelar_ajax, name='pedido_cancelar'),
    path('pedidos/<int:pedido_id>/ticket_parcial/', views.generar_ticket_parcial_pdf, name='ticket_parcial'),
]