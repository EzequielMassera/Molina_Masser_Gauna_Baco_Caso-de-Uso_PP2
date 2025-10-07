from django.shortcuts import render, get_object_or_404, redirect
from miAplicacion.administracion.models import Categoria, Carta, Proveedores, Compra_proveedores
from miAplicacion.administracion.forms import CategoriaForm, CartaForm, ProveedorForm, CompraProveedorForm
from django.views.generic import ListView, CreateView, UpdateView, DeleteView
from django.urls import reverse_lazy, reverse
from django.http import HttpResponse, JsonResponse
from django.template.loader import render_to_string
from django.db.models.functions import Lower

class CategoriaListView(ListView):
    model = Categoria
    template_name = 'administracion/carta/categorialista.html'
    context_object_name = 'categorias'

    def get_queryset(self):
        queryset = super().get_queryset()
        buscar = self.request.GET.get('buscar')
        if buscar:
            queryset = queryset.filter(nombre__icontains=buscar)
        # Ordenar categorías alfabéticamente por defecto
        return queryset.order_by(Lower('nombre'))

def categoria_tabla_ajax(request):
    buscar = request.GET.get('buscar', '')
    sort_by = request.GET.get('sort_by', 'nombre')
    order = request.GET.get('order', 'asc')
    
    categorias = Categoria.objects.all()
    
    if buscar:
        categorias = categorias.filter(nombre__icontains=buscar)
    
    # Ordenar categorías alfabéticamente
    if order == 'desc':
        categorias = categorias.order_by(Lower('nombre').desc())
    else:
        categorias = categorias.order_by(Lower('nombre').asc())
        
    html = render_to_string('administracion/carta/_categorialista_tabla.html', {'categorias': categorias})
    return HttpResponse(html)

class CategoriaCreateView(CreateView):
    model = Categoria
    form_class = CategoriaForm
    template_name = 'administracion/carta/categoriaform.html'
    success_url = reverse_lazy('categorialista')

    def get_template_names(self):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return ['administracion/carta/_categoriaform.html']
        return [self.template_name]

    def form_valid(self, form):
        form.save()
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({'success': True})
        return super().form_valid(form)
    
    def form_invalid(self, form):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return render(self.request, 'administracion/carta/_categoriaform.html', {'form': form}, status=400)
        return super().form_invalid(form)


class CategoriaUpdateView(UpdateView):
    model = Categoria
    form_class = CategoriaForm
    template_name = 'administracion/carta/categoriaform.html'
    success_url = reverse_lazy('categorialista')

    def get_template_names(self):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return ['administracion/carta/_categoriaform.html']
        return [self.template_name]

    def form_valid(self, form):
        form.save()
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({'success': True})
        return super().form_valid(form)

    def form_invalid(self, form):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return render(self.request, 'administracion/carta/_categoriaform.html', {'form': form}, status=400)
        return super().form_invalid(form)

class CategoriaDeleteView(DeleteView):
    model = Categoria
    template_name = 'administracion/carta/categoriaeliminar.html'
    success_url = reverse_lazy('categorialista')

    def get_template_names(self):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return ['administracion/carta/_categoriaconfirmdelete.html']
        return [self.template_name]

    def post(self, request, *args, **kwargs):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            self.object = self.get_object()
            self.object.delete()
            return JsonResponse({'success': True})
        
        return super().post(request, *args, **kwargs)

class CartaListView(ListView):
    model = Carta
    template_name = 'administracion/carta/cartalista.html'
    context_object_name = 'productos'
    ordering = ['categoria']

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        # Ordenar las categorías alfabéticamente (A-Z) usando Lower para ignorar mayúsculas/minúsculas
        context['categorias_filtro'] = Categoria.objects.all().order_by(Lower('nombre'))
        return context

    def get_queryset(self):
        queryset = super().get_queryset()
        buscar = self.request.GET.get('buscar')
        if buscar:
            queryset = queryset.filter(
                articulo__icontains=buscar
            ) | queryset.filter(
                categoria__nombre__icontains=buscar
            )
        return queryset

def cartalista_tabla_ajax(request):
    buscar = request.GET.get('buscar', '')
    categoria_id = request.GET.get('categoria', None)
    sort_by = request.GET.get('sort_by', 'producto')
    order = request.GET.get('order', 'asc')

    productos = Carta.objects.select_related('categoria').all()

    if categoria_id and categoria_id != 'all':
        productos = productos.filter(categoria_id=categoria_id)

    if buscar:
        productos = productos.filter(
            articulo__icontains=buscar
        ) | productos.filter(
            categoria__nombre__icontains=buscar
        )
    
    sort_map = {
        'producto': 'articulo',
        'categoria': 'categoria__nombre',
        'precio': 'precio',
        'stock': 'cantidad'
    }
    sort_field = sort_map.get(sort_by, 'articulo')

    if sort_field in ['articulo', 'categoria__nombre']:
        if order == 'desc':
            productos = productos.order_by(Lower(sort_field).desc())
        else:
            productos = productos.order_by(Lower(sort_field).asc())
    else:
        if order == 'desc':
            sort_field = f'-{sort_field}'
        productos = productos.order_by(sort_field)
        
    html = render_to_string('administracion/carta/_cartalista_tabla.html', {'productos': productos})
    return HttpResponse(html)

class CartaCreateView(CreateView):
    model = Carta
    form_class = CartaForm
    template_name = 'administracion/carta/cartaform.html'
    success_url = reverse_lazy('cartalista')

    def get_template_names(self):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return ['administracion/carta/_cartaform.html']
        return [self.template_name]

    def form_valid(self, form):
        form.save()
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({'success': True})
        return super().form_valid(form)

    def form_invalid(self, form):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return render(self.request, 'administracion/carta/_cartaform.html', {'form': form}, status=400)
        return super().form_invalid(form)

class CartaUpdateView(UpdateView):
    model = Carta
    form_class = CartaForm
    template_name = 'administracion/carta/cartaform.html'
    success_url = reverse_lazy('cartalista')

    def get_template_names(self):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return ['administracion/carta/_cartaform.html']
        return [self.template_name]

    def form_valid(self, form):
        form.save()
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({'success': True})
        return super().form_valid(form)

    def form_invalid(self, form):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return render(self.request, 'administracion/carta/_cartaform.html', {'form': form}, status=400)
        return super().form_invalid(form)

class CartaDeleteView(DeleteView):
    model = Carta
    template_name = 'administracion/carta/cartaborrar.html'
    success_url = reverse_lazy('cartalista')

    def get_template_names(self):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return ['administracion/carta/_cartaconfirmdelete.html']
        return [self.template_name]

    def post(self, request, *args, **kwargs):
        if self.request.headers.get('x-requested-with') == 'XMLHttpRequest':
            self.object = self.get_object()
            self.object.delete()
            return JsonResponse({'success': True})
        return super().post(request, *args, **kwargs)

class CompraListView(ListView):
    model = Compra_proveedores
    template_name = 'administracion/compras/compralista.html'
    context_object_name = 'compras'

    def get_queryset(self):
        queryset = super().get_queryset()
        buscar = self.request.GET.get('buscar')
        if buscar:
            queryset = queryset.filter(
                proveedor__nombre__icontains=buscar
            ) | queryset.filter(
                proveedor__apellido__icontains=buscar
            )
        return queryset

def compralista_tabla_ajax(request):
    from django.db.models import Q
    buscar = request.GET.get('buscar', '')
    compras = Compra_proveedores.objects.select_related('proveedor').all()
    if buscar:
        compras = compras.filter(
            Q(proveedor__nombre__icontains=buscar) |
            Q(proveedor__apellido__icontains=buscar) |
            Q(total__icontains=buscar) |
            Q(fecha_hora__icontains=buscar)
        )
    html = render_to_string('administracion/compras/_compralista_tabla.html', {'compras': compras})
    return HttpResponse(html)

class CompraCreateView(CreateView):
    model = Compra_proveedores
    form_class = CompraProveedorForm
    template_name = 'administracion/compras/compraform.html'
    success_url = reverse_lazy('compralista')

class CompraUpdateView(UpdateView):
    model = Compra_proveedores
    form_class = CompraProveedorForm
    template_name = 'administracion/compras/compraform.html'
    success_url = reverse_lazy('compralista')

class CompraDeleteView(DeleteView):
    model = Compra_proveedores
    template_name = 'administracion/compras/compraeliminar.html'
    success_url = reverse_lazy('compralista')

class ProveedorListView(ListView):
    model = Proveedores
    template_name = 'administracion/proveedores/proveedorlista.html'
    context_object_name = 'proveedores'

    def get_queryset(self):
        queryset = super().get_queryset()
        buscar = self.request.GET.get('buscar')
        if buscar:
            queryset = queryset.filter(
                nombre__icontains=buscar
            ) | queryset.filter(
                apellido__icontains=buscar
            )
        return queryset

def proveedorlista_tabla_ajax(request):
    buscar = request.GET.get('buscar', '')
    proveedores = Proveedores.objects.all()
    if buscar:
        proveedores = proveedores.filter(
            nombre__icontains=buscar
        ) | proveedores.filter(
            apellido__icontains=buscar
        )
    html = render_to_string('administracion/proveedores/_proveedorlista_tabla.html', {'proveedores': proveedores})
    return HttpResponse(html)

class ProveedorCreateView(CreateView):
    model = Proveedores
    form_class = ProveedorForm
    template_name = 'administracion/proveedores/proveedorform.html'
    success_url = reverse_lazy('proveedorlista')

class ProveedorUpdateView(UpdateView):
    model = Proveedores
    form_class = ProveedorForm
    template_name = 'administracion/proveedores/proveedorform.html'
    success_url = reverse_lazy('proveedorlista')

class ProveedorDeleteView(DeleteView):
    model = Proveedores
    template_name = 'administracion/proveedores/proveedoreliminar.html'
    success_url = reverse_lazy('proveedorlista')

def administrador(request):
    return render(request, 'administracion/administrador.html', {'active': 'administrador'})