from django import forms
from django.utils import timezone
from django.core.exceptions import ValidationError
from .models import Reserva
from miAplicacion.principal.models import Mesa
import datetime


class ReservaForm(forms.ModelForm):
    """Formulario principal para crear/editar reservas"""
    
    # Campos separados para fecha y hora
    fecha_reserva = forms.DateField(
        widget=forms.DateInput(attrs={
            'type': 'date',
            'class': 'form-control'
        }),
        label="Fecha de la reserva",
        initial=datetime.date.today
    )
    
    hora_reserva = forms.TimeField(
        widget=forms.TimeInput(attrs={
            'type': 'time',
            'class': 'form-control'
        }),
        label="Hora de la reserva"
    )
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        
        # Si estamos editando, extraer fecha y hora del datetime
        if self.instance and self.instance.pk and self.instance.fecha_hora_reserva:
            self.fields['fecha_reserva'].initial = self.instance.fecha_hora_reserva.date()
            self.fields['hora_reserva'].initial = self.instance.fecha_hora_reserva.time()
        
        # Configurar queryset de mesas ordenadas por número de menor a mayor
        self.fields['mesa'].queryset = Mesa.objects.all().order_by('numero')
    
    def clean_fecha_reserva(self):
        """Validar que la fecha no sea en el pasado"""
        fecha = self.cleaned_data.get('fecha_reserva')
        if fecha and fecha < datetime.date.today():
            raise ValidationError('No se pueden hacer reservas para fechas pasadas.')
        return fecha
    
    def clean_hora_reserva(self):
        """Validar hora de reserva"""
        hora = self.cleaned_data.get('hora_reserva')
        if hora:
            # Validar que no sea muy temprano o muy tarde
            if hora < datetime.time(6, 0) or hora > datetime.time(23, 59):
                raise ValidationError('El horario de reservas es de 06:00 a 23:59.')
        return hora
    
    def clean(self):
        """Validación cruzada de fecha y hora"""
        cleaned_data = super().clean()
        fecha = cleaned_data.get('fecha_reserva')
        hora = cleaned_data.get('hora_reserva')
        
        if fecha and hora:
            fecha_hora = datetime.datetime.combine(fecha, hora)
            
            # Validar que no sea en el pasado
            if fecha_hora < timezone.now():
                raise ValidationError('No se pueden hacer reservas para fechas y horas pasadas.')
        
        return cleaned_data
    
    class Meta:
        model = Reserva
        fields = [
            'nombre_cliente', 'telefono_cliente', 'mesa', 
            'cantidad_de_comensales', 'comentarios',
            'es_cumpleanos', 'menu_sin_tacc', 'menu_vegetariano', 'menu_sin_lactosa'
        ]
        widgets = {
            'nombre_cliente': forms.TextInput(attrs={
                'class': 'form-control', 
                'placeholder': 'Nombre del cliente',
                'required': True
            }),
            'telefono_cliente': forms.TextInput(attrs={
                'class': 'form-control', 
                'placeholder': 'Teléfono del cliente'
            }),
            'mesa': forms.Select(attrs={
                'class': 'form-select',
                'required': True
            }),
            'cantidad_de_comensales': forms.NumberInput(attrs={
                'class': 'form-control', 
                'min': '1',
                'max': '20',
                'value': '2'
            }),
            'comentarios': forms.Textarea(attrs={
                'class': 'form-control', 
                'rows': 3, 
                'placeholder': 'Comentarios adicionales sobre la reserva'
            }),
            'es_cumpleanos': forms.CheckboxInput(attrs={
                'class': 'form-check-input'
            }),
            'menu_sin_tacc': forms.CheckboxInput(attrs={
                'class': 'form-check-input'
            }),
            'menu_vegetariano': forms.CheckboxInput(attrs={
                'class': 'form-check-input'
            }),
            'menu_sin_lactosa': forms.CheckboxInput(attrs={
                'class': 'form-check-input'
            }),
        }
        labels = {
            'nombre_cliente': 'Nombre del cliente',
            'telefono_cliente': 'Teléfono',
            'mesa': 'Mesa',
            'cantidad_de_comensales': 'Comensales',
            'comentarios': 'Comentarios',
            'es_cumpleanos': 'Es cumpleaños',
            'menu_sin_tacc': 'Menú sin TACC',
            'menu_vegetariano': 'Menú vegetariano',
            'menu_sin_lactosa': 'Menú sin lactosa',
        }


class ReservaSearchForm(forms.Form):
    """Formulario para búsqueda y filtrado de reservas"""
    
    search = forms.CharField(
        required=False, 
        label='',
        widget=forms.TextInput(attrs={
            'class': 'form-control', 
            'placeholder': 'Buscar por nombre o teléfono'
        })
    )
    
    fecha = forms.DateField(
        required=False,
        label='Fecha',
        widget=forms.DateInput(attrs={
            'type': 'date', 
            'class': 'form-control'
        })
    )
    
    estado = forms.ChoiceField(
        required=False,
        label='Estado',
        choices=[
            ('', 'Todos los estados'),
            ('activa', 'Activas (pendientes)'),
            ('completada', 'Completadas'),
            ('cancelada', 'Canceladas'),
            ('expirada', 'Expiradas'),
        ],
        widget=forms.Select(attrs={
            'class': 'form-select'
        })
    )


class ReservaCancelForm(forms.Form):
    """Formulario simple para confirmar cancelación de reserva"""
    
    motivo = forms.CharField(
        required=False,
        label='Motivo de cancelación (opcional)',
        widget=forms.Textarea(attrs={
            'class': 'form-control',
            'rows': 2,
            'placeholder': 'Ingresa el motivo de la cancelación (opcional)'
        })
    )
    
    confirmar = forms.BooleanField(
        required=True,
        label='Confirmo que deseo cancelar esta reserva',
        widget=forms.CheckboxInput(attrs={
            'class': 'form-check-input'
        })
    )


class IniciarPedidoForm(forms.Form):
    """Formulario para iniciar un pedido desde una reserva"""
    
    confirmar = forms.BooleanField(
        required=True,
        label='Confirmo que deseo iniciar el pedido para esta reserva',
        widget=forms.CheckboxInput(attrs={
            'class': 'form-check-input'
        })
    )
    
    comentarios_adicionales = forms.CharField(
        required=False,
        label='Comentarios adicionales para el pedido',
        widget=forms.Textarea(attrs={
            'class': 'form-control',
            'rows': 2,
            'placeholder': 'Comentarios adicionales que se agregarán al pedido'
        })
    )
