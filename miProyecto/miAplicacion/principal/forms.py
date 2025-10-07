from django import forms
from .models import Zona, Mesa, Pedido, User, Comanda_Parcial, Carta

class ZonaForm(forms.ModelForm):
    class Meta:
        model = Zona
        fields = ['nombre']
        widgets = {
            'nombre': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Ej: Salón Principal'}),
        }

class MesaForm(forms.ModelForm):
    class Meta:
        model = Mesa
        fields = ['numero', 'nombre', 'capacidad', 'zona', 'posicion_x', 'posicion_y']
        widgets = {
            'numero': forms.NumberInput(attrs={'class': 'form-control'}),
            'nombre': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Ej: Ventanal'}),
            'capacidad': forms.NumberInput(attrs={'class': 'form-control'}),
            'zona': forms.HiddenInput(),
            'posicion_x': forms.HiddenInput(),
            'posicion_y': forms.HiddenInput(),
        }

    def clean_numero(self):
        numero = self.cleaned_data.get('numero')
        instance_pk = self.instance.pk if self.instance else None
        query = Mesa.objects.filter(numero=numero)
        if instance_pk:
            query = query.exclude(pk=instance_pk)
        if query.exists():
            raise forms.ValidationError("Ya existe una mesa con este número.")
        return numero

class PedidoInicialForm(forms.ModelForm):
    empleado = forms.ModelChoiceField(
        queryset=User.objects.filter(is_staff=True),
        widget=forms.Select(attrs={'class': 'form-select'}),
        label="Mozo"
    )

    class Meta:
        model = Pedido
        fields = ['empleado', 'comensales']
        widgets = {
            'comensales': forms.NumberInput(attrs={'class': 'form-control', 'min': 1, 'value': 1}),
        }

# --- FORMULARIO NUEVO PARA AÑADIR PRODUCTOS ---
class ComandaParcialForm(forms.ModelForm):
    # Campo para búsqueda de texto
    producto_busqueda = forms.CharField(
        required=True,  # Cambiado a True para forzar validación
        widget=forms.TextInput(attrs={
            'class': 'form-control producto-busqueda',
            'placeholder': 'Escribe para buscar un producto...',
            'list': 'lista-productos',
            'autocomplete': 'off'
        }),
        label=""
    )
    
    # Campo oculto para almacenar el ID de la carta seleccionada
    carta = forms.ModelChoiceField(
        queryset=Carta.objects.order_by('categoria__nombre', 'articulo'),
        widget=forms.HiddenInput(),
        required=True,
        error_messages={'required': 'Debe seleccionar un producto válido de la lista.'}
    )
    
    def clean(self):
        cleaned_data = super().clean()
        producto_busqueda = cleaned_data.get('producto_busqueda', '')
        carta = cleaned_data.get('carta')
        
        # Si tenemos texto de búsqueda pero no carta, intentamos encontrar el producto
        if producto_busqueda and not carta:
            try:
                # Usamos la misma queryset del campo carta para la búsqueda
                queryset = self.fields['carta'].queryset
                # Buscar producto por nombre exacto
                producto = queryset.filter(articulo=producto_busqueda).first()
                if producto:
                    cleaned_data['carta'] = producto
            except Exception:
                pass
        
        return cleaned_data

    class Meta:
        model = Comanda_Parcial
        fields = ['producto_busqueda', 'carta', 'cantidad']
        widgets = {
            'cantidad': forms.NumberInput(attrs={'class': 'form-control', 'value': 1, 'min': 1}),
        }