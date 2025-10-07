# URLs para administracion
from django.urls import path
from . import views

urlpatterns = [
    path('compralista', views.CompraListView.as_view(), name='compralista'),
    path('compra/nueva', views.CompraCreateView.as_view(), name='compra_nueva'),
    path('compra/<int:pk>/editar', views.CompraUpdateView.as_view(), name='compra_editar'),
    path('compra/<int:pk>/eliminar', views.CompraDeleteView.as_view(), name='compra_eliminar'),
        path('compralista/ajax/', views.compralista_tabla_ajax, name='compralista_tabla_ajax'),

    # Proveedores (Class-based views)
    path('proveedorlista', views.ProveedorListView.as_view(), name='proveedorlista'),
    path('proveedor/nuevo', views.ProveedorCreateView.as_view(), name='proveedor_nuevo'),
    path('proveedor/<int:pk>/editar', views.ProveedorUpdateView.as_view(), name='proveedor_editar'),
    path('proveedor/<int:pk>/eliminar', views.ProveedorDeleteView.as_view(), name='proveedor_eliminar'),
        path('proveedorlista/ajax/', views.proveedorlista_tabla_ajax, name='proveedorlista_tabla_ajax'),

    # Productos (Carta) - Class-based views
    path('cartalista', views.CartaListView.as_view(), name='cartalista'),
    path('cartalista/ajax/', views.cartalista_tabla_ajax, name='cartalista_tabla_ajax'),
    path('producto/nuevo', views.CartaCreateView.as_view(), name='producto_nuevo'),
    path('producto/<int:pk>/editar', views.CartaUpdateView.as_view(), name='producto_editar'),
    path('producto/<int:pk>/borrar', views.CartaDeleteView.as_view(), name='producto_eliminar'),

    # Categorías - Class-based views
    path('categorialista', views.CategoriaListView.as_view(), name='categorialista'),
    path('categorias/ajax/', views.categoria_tabla_ajax, name='categoria_tabla_ajax'),
    path('categoria/nueva', views.CategoriaCreateView.as_view(), name='categoria_nueva'),
    path('categoria/<int:pk>/editar', views.CategoriaUpdateView.as_view(), name='categoria_editar'),
    path('categoria/<int:pk>/eliminar', views.CategoriaDeleteView.as_view(), name='categoria_eliminar'),

    # Administrador
    path('administrador', views.administrador, name='administrador'),
        path('', views.administrador, name='administrador'),
]
