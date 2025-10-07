# Formularios para administracion
from django import forms
from miAplicacion.administracion.models import Categoria, Carta, Proveedores, Compra_proveedores

# Formulario para compras a proveedores
class CompraProveedorForm(forms.ModelForm):
	class Meta:
		model = Compra_proveedores
		fields = ['Archivo', 'proveedor', 'total']
		widgets = {
			'Archivo': forms.ClearableFileInput(attrs={'class': 'form-control'}),
			'proveedor': forms.Select(attrs={'class': 'form-select'}),
			'total': forms.NumberInput(attrs={'class': 'form-control'}),
		}

# Formulario para productos (Carta)
class CartaForm(forms.ModelForm):
	class Meta:
		model = Carta
		fields = ['articulo', 'precio', 'cantidad', 'descripcion', 'categoria']
		widgets = {
			'articulo': forms.TextInput(attrs={'class': 'form-control'}),
			'precio': forms.NumberInput(attrs={'class': 'form-control'}),
			'cantidad': forms.NumberInput(attrs={'class': 'form-control'}),
			'descripcion': forms.Textarea(attrs={'class': 'form-control', 'rows': 2}),
			'categoria': forms.Select(attrs={'class': 'form-select'}),
		}

# Formulario para categorías
class CategoriaForm(forms.ModelForm):
	class Meta:
		model = Categoria
		fields = ['nombre']
		widgets = {
			'nombre': forms.TextInput(attrs={'class': 'form-control'}),
		}

# Formulario para proveedores
class ProveedorForm(forms.ModelForm):
	class Meta:
		model = Proveedores
		fields = ['nombre', 'apellido', 'telefono', 'direccion', 'email']
		widgets = {
			'nombre': forms.TextInput(attrs={'class': 'form-control'}),
			'apellido': forms.TextInput(attrs={'class': 'form-control'}),
			'telefono': forms.TextInput(attrs={'class': 'form-control'}),
			'direccion': forms.TextInput(attrs={'class': 'form-control'}),
			'email': forms.EmailInput(attrs={'class': 'form-control'}),
		}